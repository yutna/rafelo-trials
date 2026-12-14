require "rails_helper"

RSpec.describe "Billing invoices", type: :request do
  let(:locale) { I18n.default_locale }
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:grants) { [ RafeloTrials::Billing::Permissions::INVOICE_READ ] }
  let(:delete_grants) { grants + [ RafeloTrials::Billing::Permissions::INVOICE_DELETE ] }

  def index_fixture
    JSON.parse(Rails.root.join("engines/billing/spec/fixtures/upstream/invoices/index.json").read)
  end

  def stub_invoices(fixture)
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: { page: "1", per_page: Rafelo::Core::ListQuery.max_per_page.to_s })
      .to_return(status: 200, body: fixture.to_json, headers: { "Content-Type" => "application/json" })
  end

  def form_token(headers)
    stub_invoices(index_fixture)
    get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}", headers: headers
    PageMatchers.page_of(response).dig("props", "meta", "formToken")
  end

  it "renders the index page contract at the maximum page size" do
    fixture = index_fixture
    stub_invoices(fixture)

    expect {
      get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}",
          headers: auth_headers(grants: grants)
    }.to within_budgets("billing/invoices/index")

    page = PageMatchers.page_of(response)
    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page.dig("props", "pagination", "total")).to eq(fixture.dig("pagination", "total"))
    expect(page.dig("props", "can", "invoice.delete", "allowed")).to be(false)
    expect(page.dig("props", "data", "items").first).to eq(
      "id" => "invoice-1",
      "number" => "INV-1000",
      "customerName" => "Ada",
      "status" => "draft",
      "total" => { "minor" => 125_000, "currency" => "THB", "exponent" => 2 },
      "issuedOn" => "2026-01-01",
      "deleteHref" => "/#{locale}/billing/invoices/invoice-1"
    )
  end

  it "offers the row delete control to a viewer with the delete grant" do
    stub_invoices(index_fixture)

    get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}",
        headers: auth_headers(grants: delete_grants)

    page = PageMatchers.page_of(response)
    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page.dig("props", "can", "invoice.delete", "allowed")).to be(true)
    expect(page.dig("props", "data", "items").first["deleteHref"]).to eq(
      "/#{locale}/billing/invoices/invoice-1"
    )
  end

  it "forbids a viewer without the invoice read grant and calls no upstream" do
    get "/#{locale}/billing/invoices",
        headers: auth_headers(grants: [ RafeloTrials::Billing::Permissions::WIDGETS_READ ])

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:get, "#{upstream_base_url}/invoices")).not_to have_been_made
  end

  it "deletes through the gateway, redirects with 303, and replays without a second call" do
    headers = auth_headers(grants: delete_grants)
    token = form_token(headers)
    stub_request(:delete, "#{upstream_base_url}/invoices/invoice-1").to_return(status: 204)

    delete "/#{locale}/billing/invoices/invoice-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(flash[:notice]).to eq(I18n.t("billing.invoices.deleted"))
    expect(response).to redirect_to("/#{locale}/billing/invoices")

    delete "/#{locale}/billing/invoices/invoice-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(a_request(:delete, "#{upstream_base_url}/invoices/invoice-1")).to have_been_made.once
  end

  it "redirects back with a message when the upstream rejects the delete" do
    headers = auth_headers(grants: delete_grants)
    token = form_token(headers)
    stub_request(:delete, "#{upstream_base_url}/invoices/invoice-1")
      .to_return(status: 422, body: '{"errors":{"base":["locked"]}}',
                 headers: { "Content-Type" => "application/json" })

    delete "/#{locale}/billing/invoices/invoice-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response).to redirect_to("/#{locale}/billing/invoices")
    expect(a_request(:delete, "#{upstream_base_url}/invoices/invoice-1")).to have_been_made.once
  end

  it "redirects back with an error and calls no upstream when the token is refused" do
    headers = auth_headers(grants: delete_grants)

    delete "/#{locale}/billing/invoices/invoice-1", params: { token: "not-a-token" }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response).to redirect_to("/#{locale}/billing/invoices")
    expect(a_request(:delete, "#{upstream_base_url}/invoices/invoice-1")).not_to have_been_made
  end

  it "forbids a viewer without the invoice delete grant and calls no upstream" do
    delete "/#{locale}/billing/invoices/invoice-1",
           params: { token: "not-a-token" }, headers: auth_headers(grants: grants)

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:delete, "#{upstream_base_url}/invoices/invoice-1")).not_to have_been_made
  end

  it "answers 404 for a delete id with an encoded delimiter and calls no upstream" do
    headers = auth_headers(grants: delete_grants)
    token = form_token(headers)

    delete "/#{locale}/billing/invoices/1%2Fnotes", params: { token: token }, headers: headers

    expect(response).to have_http_status(:not_found)
    expect(a_request(:any, /%2F|%3F/i)).not_to have_been_made
  end
end
