require_relative "../rails_helper"

RSpec.describe "Billing invoices", type: :request do
  let(:locale) { I18n.default_locale }
  let(:max_per_page) { Rafelo::Core::ListQuery.max_per_page }
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:fixture) do
    JSON.parse(
      Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json").read
    )
  end
  let(:read_headers) { auth_headers(grants: [ RafeloTrials::Billing::Permissions::INVOICE_READ ]) }
  let(:write_headers) do
    auth_headers(grants: [
      RafeloTrials::Billing::Permissions::INVOICE_READ,
      RafeloTrials::Billing::Permissions::INVOICE_CREATE
    ])
  end
  let(:create_fixture) do
    JSON.parse(
      Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/create.json").read
    )
  end

  def stub_invoices
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: { page: "1", per_page: max_per_page.to_s })
      .to_return(
        status: 200,
        body: fixture.to_json,
        headers: { "Content-Type" => "application/json" }
      )
  end

  def page_props
    PageMatchers.page_of(response).fetch("props")
  end

  def form_token(headers, path)
    get path, headers: headers
    expect(response).to have_http_status(:ok)
    page_props.dig("meta", "formToken")
  end

  it "renders the index page contract at the maximum page size" do
    stub_invoices

    expect do
      get "/#{locale}/billing/invoices?per_page=#{max_per_page}", headers: read_headers
    end.to within_budgets("billing/invoices/index")

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")

    expect(page_props.dig("pagination", "total")).to eq(fixture.dig("pagination", "total"))
    expect(page_props.dig("data", "newInvoiceHref")).to eq("/#{locale}/billing/invoices/new")
    expect(page_props.dig("can", "invoice.create", "allowed")).to be(false)
    items = page_props.dig("data", "items")
    expect(items.length).to eq(max_per_page)
    expect(items.first).to eq(
      "id" => "invoice-1",
      "number" => "INV-1001",
      "customerName" => "Ada",
      "status" => "open",
      "total" => { "minor" => 125_000, "currency" => "THB", "exponent" => 2 },
      "issuedOn" => "2026-11-12"
    )
  end

  it "keeps the wire issue date Gregorian in Thai" do
    stub_invoices

    get "/th/billing/invoices?per_page=#{max_per_page}", headers: read_headers

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(page_props.dig("data", "items", 0, "issuedOn")).to eq("2026-11-12")
    expect(page_props.dig("app", "locale")).to eq("th")
  end

  it "shows the Billing navigation entry only when the viewer may read invoices" do
    get "/en", headers: auth_headers(grants: [])
    expect(page_props.fetch("nav").map { |entry| entry["key"] }).not_to include("billing")

    get "/en", headers: read_headers
    expect(page_props.fetch("nav").map { |entry| entry["key"] }).to include("billing")
  end

  it "offers the new-invoice link only when the viewer may create invoices" do
    stub_invoices

    get "/en/billing/invoices?per_page=#{max_per_page}", headers: read_headers
    expect(page_props.dig("can", "invoice.create", "allowed")).to be(false)
    expect(page_props.dig("data", "newInvoiceHref")).to eq("/en/billing/invoices/new")

    get "/en/billing/invoices?per_page=#{max_per_page}", headers: write_headers
    expect(page_props.dig("can", "invoice.create", "allowed")).to be(true)
  end

  it "renders the new page contract and budgets with the form token and currency exponent" do
    expect do
      get "/#{locale}/billing/invoices/new", headers: write_headers
    end.to within_budgets("billing/invoices/new")

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/new")
    expect(response).to be_within_props_budget("billing/invoices/new")
    expect(response).to have_resolvable_hrefs("billing/invoices/new")
    expect(response).to match_policy_capabilities("billing/invoices/new")
    expect(page_props.dig("meta", "formToken")).to be_present
    expect(page_props.dig("data")).to include(
      "createHref" => "/#{locale}/billing/invoices",
      "indexHref" => "/#{locale}/billing/invoices",
      "currency" => { "code" => "THB", "exponent" => 2 }
    )
  end

  it "creates through the gateway, redirects with 303 to the list, and replays without a second call" do
    headers = write_headers
    token = form_token(headers, "/#{locale}/billing/invoices/new")
    stub_request(:post, "#{upstream_base_url}/invoices")
      .with do |request|
        JSON.parse(request.body) == {
          "customer_name" => "Ada",
          "status" => "open",
          "total_minor" => 125_000,
          "currency" => "THB"
        }
      end
      .to_return(status: 201, body: create_fixture.to_json,
                 headers: { "Content-Type" => "application/json" })

    params = { customerName: "Ada", status: "open", total: "1250.00", token: token }
    post "/#{locale}/billing/invoices", params: params, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/#{locale}/billing/invoices")
    expect(flash[:notice]).to eq(I18n.t("billing.invoices.created", number: "INV-1126"))
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.upstream_id).to eq("invoice-126")
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)

    post "/#{locale}/billing/invoices", params: params, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(a_request(:post, "#{upstream_base_url}/invoices")).to have_been_made.once
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
  end

  it "redirects back with translated field errors when the form is invalid" do
    headers = write_headers

    post "/en/billing/invoices",
         params: { customerName: "", status: "bogus", total: "not-a-number", token: "unused" },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/en/billing/invoices/new")
    follow_redirect(headers.fetch("Cookie"))
    expect(page_props.fetch("errors")).to include(
      "customerName" => "can't be blank",
      "status" => "is not valid",
      "total" => "is not valid"
    )
    expect(a_request(:post, "#{upstream_base_url}/invoices")).not_to have_been_made
  end

  it "shows validation errors in Thai" do
    headers = write_headers

    post "/th/billing/invoices",
         params: { customerName: "", status: "open", total: "1.234", token: "unused" },
         headers: headers

    expect(response).to have_http_status(:see_other)
    follow_redirect(headers.fetch("Cookie"))
    expect(page_props.dig("errors", "customerName")).to eq(
      I18n.t("core.errors.fields.blank", locale: :th)
    )
    expect(page_props.dig("errors", "total")).to eq(
      I18n.t("core.errors.fields.invalid", locale: :th)
    )
  end

  it "maps upstream 422 field errors next to the fields and unknown fields to base" do
    headers = write_headers
    token = form_token(headers, "/#{locale}/billing/invoices/new")
    stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(
        status: 422,
        body: { errors: { customer_name: [ "taken" ], total_minor: [ "invalid" ], mystery: [ "invalid" ] } }.to_json,
        headers: { "Content-Type" => "application/json" }
      )

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.00", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/#{locale}/billing/invoices/new")
    follow_redirect(headers.fetch("Cookie"))
    expect(page_props.fetch("errors")).to include(
      "customerName" => "has already been taken",
      "total" => "is not valid",
      "base" => "is not valid"
    )
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "failure").last
    expect(event.action).to eq("create")
  end

  it "redirects back with a base error when the upstream answers 409" do
    headers = write_headers
    token = form_token(headers, "/#{locale}/billing/invoices/new")
    stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(status: 409, body: { error: { code: "resource.conflict" } }.to_json,
                 headers: { "Content-Type" => "application/json" })

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.00", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/#{locale}/billing/invoices/new")
    follow_redirect(headers.fetch("Cookie"))
    expect(page_props.dig("errors", "base")).to eq(I18n.t("core.errors.fields.conflict"))
  end

  it "answers 403 on new and create without the create permission and calls no upstream" do
    get "/en/billing/invoices/new", headers: read_headers
    expect(response).to have_http_status(:forbidden)

    post "/en/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.00", token: "unused" },
         headers: read_headers

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:post, "#{upstream_base_url}/invoices")).not_to have_been_made
  end

  it "answers 403 without calling the upstream when the viewer may not read invoices" do
    headers = auth_headers(grants: [])

    get "/en/billing/invoices", headers: headers

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:any, "#{upstream_base_url}/invoices")).not_to have_been_made
  end
end
