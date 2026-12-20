require "rails_helper"

RSpec.describe "billing/invoices", type: :request do
  let(:locale) { I18n.default_locale }
  let(:read_permission) { RafeloTrials::Billing::Permissions::INVOICE_READ }
  let(:create_permission) { RafeloTrials::Billing::Permissions::INVOICE_CREATE }
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:headers) { auth_headers(grants: [ read_permission, create_permission ]) }
  let(:read_headers) { auth_headers(grants: [ read_permission ]) }

  def fixture_path(name)
    Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices", name)
  end

  def fixture_json(name)
    JSON.parse(fixture_path(name).read)
  end

  def stub_invoices(payload = fixture_json("index.json"))
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including({}))
      .to_return(
        status: 200,
        body: payload.to_json,
        headers: { "Content-Type" => "application/json" }
      )
  end

  def stub_create(status: 201, body: fixture_json("create.json"))
    stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(
        status: status,
        body: body.to_json,
        headers: { "Content-Type" => "application/json" }
      )
  end

  def new_token(path = "/#{locale}/billing/invoices/new", request_headers: headers)
    get path, headers: request_headers
    PageMatchers.page_of(response).dig("props", "meta", "formToken")
  end

  it "renders the index page contract at the maximum page size" do
    fixture = fixture_json("index.json")
    items = fixture.fetch("items")
    total = fixture.dig("pagination", "total")
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: { page: "1", per_page: Rafelo::Core::ListQuery.max_per_page.to_s })
      .to_return(
        status: 200,
        body: { items: items, pagination: { total: total } }.to_json,
        headers: { "Content-Type" => "application/json" }
      )

    expect {
      get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}", headers: headers
    }.to within_budgets("billing/invoices/index")

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")

    page = PageMatchers.page_of(response)
    expect(page["component"]).to eq("billing/invoices/index")
    expect(page.dig("props", "data", "items").length).to eq(Rafelo::Core::ListQuery.max_per_page)
    expect(page.dig("props", "data", "items").first).to eq(
      "id" => "inv-1",
      "number" => "INV-1000",
      "customerName" => "Ada",
      "customerEmail" => "ada@example.com",
      "status" => "draft",
      "total" => { "minor" => 125_000, "currency" => "THB", "exponent" => 2 },
      "issuedOn" => "2026-01-01"
    )
    expect(page.dig("props", "pagination", "total")).to eq(total)
    expect(page.dig("props", "data", "newInvoiceHref")).to eq("/#{locale}/billing/invoices/new")
    expect(page.dig("props", "can", "invoice.create", "allowed")).to be(true)
    expect(page.dig("props", "nav").find { |entry| entry["key"] == "billing" }).to include(
      "label" => "Billing",
      "current" => true
    )
  end

  it "does not offer create to a viewer without the invoice create permission" do
    stub_invoices

    get "/#{locale}/billing/invoices", headers: read_headers

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    page = PageMatchers.page_of(response)
    expect(page.dig("props", "can", "invoice.create", "allowed")).to be(false)
    expect(page.dig("props", "data", "newInvoiceHref")).to eq("/#{locale}/billing/invoices/new")
  end

  it "renders the page under the Thai locale at the maximum page size with the wire date still Gregorian" do
    fixture = fixture_json("index.json")
    items = fixture.fetch("items")
    total = fixture.dig("pagination", "total")
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: { page: "1", per_page: Rafelo::Core::ListQuery.max_per_page.to_s })
      .to_return(
        status: 200,
        body: { items: items, pagination: { total: total } }.to_json,
        headers: { "Content-Type" => "application/json" }
      )

    expect {
      get "/th/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}", headers: read_headers
    }.to within_budgets("billing/invoices/index")

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    page = PageMatchers.page_of(response)
    expect(page["component"]).to eq("billing/invoices/index")
    expect(page.dig("props", "data", "items").length).to eq(Rafelo::Core::ListQuery.max_per_page)
    expect(page.dig("props", "data", "items").first.fetch("customerEmail")).to eq("ada@example.com")
    expect(page.dig("props", "data", "items").first.fetch("issuedOn")).to eq("2026-01-01")
  end

  it "forbids a viewer without the invoice read permission and makes no upstream call" do
    headers = auth_headers(grants: [])

    [ "/en/billing/invoices", "/en/billing" ].each do |path|
      get path, headers: headers

      expect(response).to have_http_status(:forbidden)
      page = PageMatchers.page_of(response)
      expect(page.dig("props", "nav").map { |entry| entry["key"] }).not_to include("billing")
    end

    expect(a_request(:any, /localhost:4000/)).not_to have_been_made
  end

  it "renders the new invoice page contract with the form token" do
    expect {
      get "/#{locale}/billing/invoices/new", headers: headers
    }.to within_budgets("billing/invoices/new")

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/new")
    expect(response).to be_within_props_budget("billing/invoices/new")
    expect(response).to have_resolvable_hrefs("billing/invoices/new")
    expect(response).to match_policy_capabilities("billing/invoices/new")

    page = PageMatchers.page_of(response)
    expect(page["component"]).to eq("billing/invoices/new")
    expect(page.dig("props", "meta", "formToken")).to be_present
    expect(page.dig("props", "data", "createHref")).to eq("/#{locale}/billing/invoices")
    expect(page.dig("props", "data", "indexHref")).to eq("/#{locale}/billing/invoices")
    expect(page.dig("props", "data", "currency")).to eq("code" => "THB", "exponent" => 2)
  end

  it "forbids the new page and create without the invoice create permission and calls no upstream" do
    get "/#{locale}/billing/invoices/new", headers: read_headers

    expect(response).to have_http_status(:forbidden)

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.00", token: "any-token" },
         headers: read_headers

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:post, "#{upstream_base_url}/invoices")).not_to have_been_made
    expect(Rafelo::Core::IdempotencyKey.count).to eq(0)
  end

  it "creates through the gateway, redirects to the list with 303, and replays without a second call" do
    token = new_token
    stub_create

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.00", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices")
    expect(flash[:notice]).to eq(I18n.t("billing.invoices.created", number: "INV-2000"))
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("create")
    expect(event.upstream_id).to eq("inv-101")
    expect(
      a_request(:post, "#{upstream_base_url}/invoices").with do |request|
        JSON.parse(request.body) == {
          "customer_name" => "Ada",
          "status" => "open",
          "total_minor" => 125_000,
          "currency" => "THB"
        }
      end
    ).to have_been_made.once

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.00", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices")
    expect(a_request(:post, "#{upstream_base_url}/invoices")).to have_been_made.once
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
  end

  it "redirects back with translated errors next to the fields when the form is invalid" do
    token = new_token
    stub_create

    post "/#{locale}/billing/invoices",
         params: { customerName: "", status: "void", total: "12.345", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices/new")
    expect(a_request(:post, "#{upstream_base_url}/invoices")).not_to have_been_made

    follow_redirect(headers.fetch("Cookie"))
    expect(response).to have_http_status(:ok)
    errors = PageMatchers.page_of(response).dig("props", "errors")
    expect(errors["customerName"]).to eq(I18n.t("core.errors.fields.blank"))
    expect(errors["status"]).to eq(I18n.t("core.errors.fields.invalid"))
    expect(errors["total"]).to eq(I18n.t("core.errors.fields.invalid"))
  end

  it "translates invalid form errors in Thai" do
    token = new_token("/th/billing/invoices/new")

    post "/th/billing/invoices",
         params: { customerName: "", status: "void", total: "abc", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/th/billing/invoices/new")

    follow_redirect(headers.fetch("Cookie"))
    errors = PageMatchers.page_of(response).dig("props", "errors")
    expect(errors["customerName"]).to eq(I18n.t("core.errors.fields.blank", locale: :th))
    expect(errors["status"]).to eq(I18n.t("core.errors.fields.invalid", locale: :th))
    expect(errors["total"]).to eq(I18n.t("core.errors.fields.invalid", locale: :th))
  end

  it "maps an upstream 422 to translated field errors and an unknown field to base" do
    token = new_token
    stub_create(status: 422, body: fixture_json("validation.json"))

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "paid", total: "10.00", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices/new")

    follow_redirect(headers.fetch("Cookie"))
    errors = PageMatchers.page_of(response).dig("props", "errors")
    expect(errors["customerName"]).to eq(I18n.t("core.errors.fields.too_long"))
    expect(errors["status"]).to eq(I18n.t("core.errors.fields.invalid"))
    expect(errors["total"]).to eq(I18n.t("core.errors.fields.invalid"))
    expect(errors["base"]).to eq(I18n.t("core.errors.fields.taken"))
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "failure").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("create")
  end

  it "redirects back with a base error when the upstream answers 409" do
    token = new_token
    stub_create(status: 409, body: {})

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "cancelled", total: "10", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices/new")

    follow_redirect(headers.fetch("Cookie"))
    expect(PageMatchers.page_of(response).dig("props", "errors", "base")).to eq(
      I18n.t("core.errors.fields.conflict")
    )
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "failure").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("create")
  end
end
