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
  let(:write_headers) do
    auth_headers(grants: [
      RafeloTrials::Billing::Permissions::INVOICE_READ,
      RafeloTrials::Billing::Permissions::INVOICE_CREATE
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

  def stub_invoice_create(status: 201, body: nil)
    body ||= Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/create.json").read
    stub_request(:post, "#{upstream_base_url}/invoices")
      .with(
        body: { customer_name: "Ada", status: "open", total: "1250.50" }.to_json,
        headers: { "Content-Type" => "application/json" }
      )
      .to_return(status: status, body: body, headers: { "Content-Type" => "application/json" })
  end

  def form_token(headers)
    get "/#{I18n.default_locale}/billing/invoices", headers: headers
    PageMatchers.page_of(response).dig("props", "meta", "formToken")
  end

  def new_form_token(headers)
    get "/#{I18n.default_locale}/billing/invoices/new", headers: headers
    PageMatchers.page_of(response).dig("props", "meta", "formToken")
  end

  def page_body
    PageMatchers.page_of(response)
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

  it "offers the add-invoice link only when invoice.create is allowed" do
    stub_invoice_index(query: { page: "1", per_page: "25" })

    get "/en/billing/invoices", headers: write_headers
    expect(response).to have_http_status(:ok)
    expect(page_body.dig("props", "can", "invoice.create", "allowed")).to be(true)
    expect(page_body.dig("props", "data", "newHref")).to end_with("/en/billing/invoices/new")

    get "/en/billing/invoices", headers: read_headers
    expect(response).to have_http_status(:ok)
    expect(page_body.dig("props", "can", "invoice.create", "allowed")).to be(false)
  end

  it "renders the new page contract with a form token" do
    expect do
      get "/#{I18n.default_locale}/billing/invoices/new", headers: write_headers
    end.to within_budgets("billing/invoices/new")

    expect(response).to have_http_status(:ok)
    expect(page_body["component"]).to eq("billing/invoices/new")
    expect(response).to match_page_schema("billing/invoices/new")
    expect(response).to be_within_props_budget("billing/invoices/new")
    expect(response).to have_resolvable_hrefs("billing/invoices/new")
    expect(response).to match_policy_capabilities("billing/invoices/new")
    expect(page_body.dig("props", "meta", "formToken")).to be_present
    expect(page_body.dig("props", "data", "createHref")).to end_with("/en/billing/invoices")
    expect(page_body.dig("props", "data", "indexHref")).to end_with("/en/billing/invoices")
  end

  it "creates an invoice with the idempotency claim and redirects to the list" do
    token = new_form_token(write_headers)
    stub_invoice_create

    params = { customerName: "Ada", status: "open", total: "1250.50", token: token }
    post "/en/billing/invoices", params: params, headers: write_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/en/billing/invoices")
    expect(flash[:notice]).to eq(I18n.t("billing.invoices.created"))
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("create")
    expect(a_request(:post, "#{upstream_base_url}/invoices")).to have_been_made.once

    post "/en/billing/invoices", params: params, headers: write_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/en/billing/invoices")
    expect(a_request(:post, "#{upstream_base_url}/invoices")).to have_been_made.once
  end

  it "redirects back with translated errors when the form is invalid" do
    post "/en/billing/invoices",
         params: { customerName: "", status: "unknown", total: "not-a-number", token: "bad" },
         headers: write_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/en/billing/invoices/new")
    follow_redirect(write_headers.fetch("Cookie"))
    errors = page_body.dig("props", "errors")
    expect(errors).to include(
      "customerName" => "can't be blank",
      "status" => "is not valid",
      "total" => "is not valid"
    )
    expect(Rafelo::Core::IdempotencyKey.count).to eq(0)
    expect(a_request(:post, "#{upstream_base_url}/invoices")).not_to have_been_made
  end

  it "redirects back with translated errors when the upstream rejects the create" do
    token = new_form_token(write_headers)
    stub_invoice_create(
      status: 422,
      body: '{"errors":{"customer_name":["taken"],"unknown_field":["oops"]}}'
    )

    post "/en/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.50", token: token },
         headers: write_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/en/billing/invoices/new")
    follow_redirect(write_headers.fetch("Cookie"))
    errors = page_body.dig("props", "errors")
    expect(errors).to include(
      "customerName" => "has already been taken",
      "base" => "is not valid"
    )
  end

  it "redirects back with a conflict base error when the upstream answers 409" do
    token = new_form_token(write_headers)
    stub_invoice_create(status: 409, body: "{}")

    post "/en/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.50", token: token },
         headers: write_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/en/billing/invoices/new")
    follow_redirect(write_headers.fetch("Cookie"))
    expect(page_body.dig("props", "errors", "base")).to eq("The record changed since you opened it.")
  end

  it "refuses new and create without the create permission and calls no upstream" do
    get "/en/billing/invoices/new", headers: read_headers
    expect(response).to have_http_status(:forbidden)

    post "/en/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.50", token: "bad" },
         headers: read_headers
    expect(response).to have_http_status(:forbidden)
    expect(a_request(:any, %r{#{upstream_base_url}/invoices})).not_to have_been_made
  end
end
