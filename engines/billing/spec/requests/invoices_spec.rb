require "rails_helper"

RSpec.describe "billing/invoices", type: :request do
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:read_headers) do
    auth_headers(grants: [ RafeloTrials::Billing::Permissions::INVOICE_READ ])
  end
  let(:delete_headers) do
    auth_headers(grants: [
      RafeloTrials::Billing::Permissions::INVOICE_READ,
      RafeloTrials::Billing::Permissions::INVOICE_DELETE
    ])
  end

  def stub_invoice_index(fixture: "index.json", query: nil)
    stub = stub_request(:get, "#{upstream_base_url}/invoices")
    stub = stub.with(query: query) if query
    stub.to_return(
      status: 200,
      body: Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices", fixture).read,
      headers: { "Content-Type" => "application/json" }
    )
  end

  def form_token(headers)
    get "/#{I18n.default_locale}/billing/invoices", headers: headers
    PageMatchers.page_of(response).dig("props", "meta", "formToken")
  end

  it "renders the index page contract at the maximum page size" do
    max = Rafelo::Core::ListQuery.max_per_page
    fixture = JSON.parse(
      Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json").read
    )
    stub_invoice_index(query: { page: "1", per_page: max.to_s })

    expect do
      get "/#{I18n.default_locale}/billing/invoices", params: { per_page: max }, headers: read_headers
    end.to within_budgets("billing/invoices/index")

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")

    props = PageMatchers.page_of(response).fetch("props")
    expect(props.dig("pagination", "total")).to eq(fixture.dig("pagination", "total"))
    first = fixture.fetch("items").first
    expect(props.dig("data", "items").first).to eq(
      "id" => first.fetch("id"),
      "number" => first.fetch("number"),
      "customerName" => first.dig("customer", "name"),
      "customerEmail" => first.fetch("customer_email"),
      "status" => first.fetch("status"),
      "total" => {
        "minor" => first.fetch("total_minor"),
        "currency" => first.fetch("currency"),
        "exponent" => Rafelo::Core::Money.exponent(first.fetch("currency"))
      },
      "issuedOn" => first.fetch("issued_on"),
      "deleteHref" => "/#{I18n.default_locale}/billing/invoices/#{first.fetch("id")}"
    )
  end

  it "renders in Thai with translated copy" do
    stub_invoice_index(query: { page: "1", per_page: "25" })

    get "/th/billing/invoices", headers: read_headers

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    props = PageMatchers.page_of(response).fetch("props")
    expect(props.dig("app", "locale")).to eq("th")
    expect(props.dig("data", "items", 0, "customerEmail")).to eq("customer.1@example.test")
    expect(props.fetch("nav").map { |entry| entry.fetch("label") }).to include("การเรียกเก็บเงิน")
  end

  it "denies a viewer without the invoice read permission before calling the upstream" do
    stub_invoice_index

    get "/en/billing/invoices", headers: auth_headers(grants: [])

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:get, "#{upstream_base_url}/invoices")).not_to have_been_made
  end

  it "offers the delete capability only to viewers with the delete grant" do
    stub_invoice_index(query: { page: "1", per_page: "25" })

    get "/en/billing/invoices", headers: read_headers
    expect(PageMatchers.page_of(response).dig("props", "can", "invoice.delete", "allowed"))
      .to be(false)

    get "/en/billing/invoices", headers: delete_headers
    expect(PageMatchers.page_of(response).dig("props", "can", "invoice.delete", "allowed"))
      .to be(true)
  end

  it "deletes from the row with a 303 and replays without another upstream call" do
    stub_invoice_index(query: { page: "1", per_page: "25" })
    token = form_token(delete_headers)
    stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(status: 204, body: "")

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: delete_headers
    expect(response).to have_http_status(:see_other)
    expect(response).to redirect_to("/en/billing/invoices")
    expect(flash[:notice]).to eq(I18n.t("billing.invoices.deleted"))
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("destroy")
    expect(event.upstream_id).to eq("inv-1")

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: delete_headers
    expect(response).to have_http_status(:see_other)
    expect(a_request(:delete, "#{upstream_base_url}/invoices/inv-1")).to have_been_made.once
  end

  it "refuses a delete without the delete grant and calls no upstream" do
    stub_invoice_index(query: { page: "1", per_page: "25" })
    token = form_token(read_headers)

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: read_headers

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:delete, "#{upstream_base_url}/invoices/inv-1")).not_to have_been_made
  end

  it "redirects back with a base error when the upstream conflicts" do
    stub_invoice_index(query: { page: "1", per_page: "25" })
    token = form_token(delete_headers)
    stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(status: 409, body: "{}", headers: { "Content-Type" => "application/json" })

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: delete_headers
    expect(response).to have_http_status(:see_other)
    expect(response).to redirect_to("/en/billing/invoices")

    follow_redirect(delete_headers.fetch("Cookie"))
    expect(PageMatchers.page_of(response).dig("props", "errors", "base"))
      .to eq(I18n.t("core.errors.fields.conflict"))
  end

  it "redirects back with a base error when the upstream rejects the delete" do
    stub_invoice_index(query: { page: "1", per_page: "25" })
    token = form_token(delete_headers)
    stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(status: 422, body: '{"errors":{"base":["invalid"]}}',
                 headers: { "Content-Type" => "application/json" })

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: delete_headers
    expect(response).to have_http_status(:see_other)
    expect(response).to redirect_to("/en/billing/invoices")

    follow_redirect(delete_headers.fetch("Cookie"))
    expect(PageMatchers.page_of(response).dig("props", "errors", "base"))
      .to eq(I18n.t("core.errors.fields.invalid"))
  end
end
