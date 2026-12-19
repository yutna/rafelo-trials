require_relative "../rails_helper"

RSpec.describe "Billing invoices", type: :request do
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:headers) { auth_headers(grants: [ RafeloTrials::Billing::Permissions::INVOICE_READ ]) }
  let(:create_headers) do
    auth_headers(grants: [
      RafeloTrials::Billing::Permissions::INVOICE_READ,
      RafeloTrials::Billing::Permissions::INVOICE_CREATE
    ])
  end
  let(:fixture) do
    JSON.parse(
      Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json").read
    )
  end
  let(:create_fixture) do
    Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/create.json").read
  end

  def stub_invoices(items:, total:, page: "1", per_page: "100")
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: { page: page, per_page: per_page })
      .to_return(
        status: 200,
        body: { items: items, pagination: { total: total } }.to_json,
        headers: { "Content-Type" => "application/json" }
      )
  end

  def create_form_token(headers)
    get "/en/billing/invoices/new", headers: headers
    expect(response).to have_http_status(:ok)
    PageMatchers.page_of(response).dig("props", "meta", "formToken")
  end

  def json_headers
    { "Content-Type" => "application/json" }
  end

  it "renders the index page contract at the maximum page size" do
    items = fixture.fetch("items")
    total = fixture.dig("pagination", "total")
    stub_invoices(items: items, total: total)

    expect do
      get "/en/billing/invoices?per_page=100", headers: headers
    end.to within_budgets("billing/invoices/index")

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")

    page = PageMatchers.page_of(response)
    expect(page["component"]).to eq("billing/invoices/index")
    expect(page.dig("props", "pagination", "total")).to eq(total)
    expect(page.dig("props", "pagination", "perPage")).to eq(100)
    expect(page.dig("props", "data", "items").length).to eq(100)
    expect(page.dig("props", "data", "items").first).to eq(
      "id" => "inv-1",
      "number" => "INV-1000",
      "customerName" => "Ada",
      "customerEmail" => "ada@example.com",
      "status" => "draft",
      "total" => { "minor" => 125000, "currency" => "THB", "exponent" => 2 },
      "issuedOn" => "2026-01-01"
    )
    expect(page.dig("props", "data", "newHref")).to eq("/en/billing/invoices/new")
    expect(page.dig("props", "can", "invoice.create")).to eq(
      "allowed" => false, "reason" => "forbidden"
    )
    nav_entry = page.dig("props", "nav").find { |entry| entry["key"] == "billing" }
    expect(nav_entry["path"]).to eq("/en/billing/")
    expect(nav_entry["current"]).to be(true)
  end

  it "offers the new-invoice capability to a viewer with invoice.create" do
    stub_invoices(items: [ fixture.fetch("items").first ], total: 1)

    get "/en/billing/invoices?per_page=100", headers: create_headers

    expect(response).to have_http_status(:ok)
    page = PageMatchers.page_of(response)
    expect(page.dig("props", "can", "invoice.create")).to eq(
      "allowed" => true, "reason" => nil
    )
    expect(page.dig("props", "data", "newHref")).to eq("/en/billing/invoices/new")
  end

  it "renders the Thai locale at the maximum page size while keeping Gregorian wire dates" do
    items = fixture.fetch("items")
    total = fixture.dig("pagination", "total")
    stub_invoices(items: items, total: total)

    expect do
      get "/th/billing/invoices?per_page=100", headers: headers
    end.to within_budgets("billing/invoices/index")

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")

    page = PageMatchers.page_of(response)
    expect(page.dig("props", "app", "locale")).to eq("th")
    expect(page.dig("props", "data", "items").length).to eq(100)
    expect(page.dig("props", "data", "items", 0, "customerEmail")).to eq("ada@example.com")
    expect(page.dig("props", "data", "items", 0, "issuedOn")).to eq("2026-01-01")
    expect(page.dig("props", "nav").find { |entry| entry["key"] == "billing" }["label"])
      .to eq("การเรียกเก็บเงิน")
  end

  it "refuses a viewer without the read grant and makes no upstream call" do
    upstream = stub_request(:get, "#{upstream_base_url}/invoices")
    forbidden_headers = auth_headers(grants: [ RafeloTrials::Billing::Permissions::INVOICE_CREATE ])

    get "/en/billing/invoices", headers: forbidden_headers

    expect(response).to have_http_status(:forbidden)
    expect(response.body).to include("auth.forbidden")
    expect(upstream).not_to have_been_requested
  end

  it "renders the empty list state" do
    stub_invoices(items: [], total: 0)

    get "/en/billing/invoices?per_page=100", headers: headers

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    page = PageMatchers.page_of(response)
    expect(page.dig("props", "data", "items")).to eq([])
    expect(page.dig("props", "pagination", "total")).to eq(0)
    expect(page.dig("props", "pagination", "pageCount")).to eq(0)
  end

  it "renders the new page contract with fields, token, and create action URL" do
    expect do
      get "/en/billing/invoices/new", headers: create_headers
    end.to within_budgets("billing/invoices/new")

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/new")
    expect(response).to be_within_props_budget("billing/invoices/new")
    expect(response).to have_resolvable_hrefs("billing/invoices/new")
    expect(response).to match_policy_capabilities("billing/invoices/new")

    page = PageMatchers.page_of(response)
    expect(page["component"]).to eq("billing/invoices/new")
    expect(page.dig("props", "data", "createHref")).to eq("/en/billing/invoices")
    expect(page.dig("props", "data", "indexHref")).to eq("/en/billing/invoices")
    expect(page.dig("props", "meta", "formToken")).to be_present
  end

  it "creates an invoice with the idempotency claim, redirects 303 to the list, and replays without a second call" do
    token = create_form_token(create_headers)
    upstream = stub_request(:post, "#{upstream_base_url}/invoices")
      .with do |request|
        JSON.parse(request.body) == {
          "customer_name" => "Ada",
          "status" => "open",
          "total_minor" => 125050,
          "currency" => "THB"
        }
      end
      .to_return(status: 201, body: create_fixture, headers: json_headers)

    post "/en/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.50", token: token },
         headers: create_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/en/billing/invoices")
    expect(flash[:notice]).to eq(I18n.t("billing.invoices.created", number: "INV-1100"))
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("create")
    expect(event.upstream_id).to eq("inv-101")

    post "/en/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.50", token: token },
         headers: create_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/en/billing/invoices")
    expect(upstream).to have_been_requested.once
  end

  it "redirects back with translated errors when the form is invalid" do
    token = create_form_token(create_headers)
    upstream = stub_request(:post, "#{upstream_base_url}/invoices")

    post "/en/billing/invoices",
         params: { customerName: "", status: "bogus", total: "12.345", token: token },
         headers: create_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/en/billing/invoices/new")
    expect(upstream).not_to have_been_requested
    expect(Rafelo::Core::AuditEvent.where(event: "write", outcome: "failure")).to exist

    follow_redirect(create_headers.fetch("Cookie"))
    errors = PageMatchers.page_of(response).dig("props", "errors")
    expect(errors["customerName"]).to eq(I18n.t("core.errors.fields.blank"))
    expect(errors["status"]).to eq(I18n.t("core.errors.fields.invalid"))
    expect(errors["total"]).to eq(I18n.t("core.errors.fields.invalid"))
  end

  it "maps upstream 422 field errors and unknown fields back to the form" do
    token = create_form_token(create_headers)
    upstream = stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(
        status: 422,
        body: {
          errors: {
            customer_name: [ "taken" ],
            total_minor: [ "invalid" ],
            mystery: [ "bad" ]
          }
        }.to_json,
        headers: json_headers
      )

    post "/en/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.50", token: token },
         headers: create_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/en/billing/invoices/new")
    expect(upstream).to have_been_requested.once

    follow_redirect(create_headers.fetch("Cookie"))
    errors = PageMatchers.page_of(response).dig("props", "errors")
    expect(errors["customerName"]).to eq(I18n.t("core.errors.fields.taken"))
    expect(errors["total"]).to eq(I18n.t("core.errors.fields.invalid"))
    expect(errors["base"]).to eq(I18n.t("core.errors.fields.invalid"))
  end

  it "redirects back with a conflict error when the upstream answers 409" do
    token = create_form_token(create_headers)
    stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(
        status: 409,
        body: { error: { code: "resource.conflict" } }.to_json,
        headers: json_headers
      )

    post "/en/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.50", token: token },
         headers: create_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/en/billing/invoices/new")

    follow_redirect(create_headers.fetch("Cookie"))
    errors = PageMatchers.page_of(response).dig("props", "errors")
    expect(errors["base"]).to eq(I18n.t("core.errors.fields.conflict"))
  end

  it "refuses a viewer without the create grant on new and create before any upstream call" do
    upstream = stub_request(:any, /#{Regexp.escape(upstream_base_url)}/)

    get "/en/billing/invoices/new", headers: headers
    expect(response).to have_http_status(:forbidden)
    expect(response.body).to include("auth.forbidden")

    post "/en/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.50", token: "bad-token" },
         headers: headers
    expect(response).to have_http_status(:forbidden)
    expect(response.body).to include("auth.forbidden")
    expect(upstream).not_to have_been_requested
    expect(Rafelo::Core::IdempotencyKey.count).to eq(0)
  end
end
