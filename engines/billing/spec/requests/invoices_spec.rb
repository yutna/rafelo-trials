require "rails_helper"

RSpec.describe "Billing invoices", type: :request do
  let(:locale) { I18n.default_locale }
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:fixture) do
    JSON.parse(
      Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json").read
    )
  end
  let(:create_fixture) do
    JSON.parse(
      Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/create.json").read
    )
  end
  let(:headers) do
    auth_headers(grants: [
      RafeloTrials::Billing::Permissions::INVOICE_READ,
      RafeloTrials::Billing::Permissions::INVOICE_CREATE
    ])
  end
  let(:read_headers) do
    auth_headers(grants: [ RafeloTrials::Billing::Permissions::INVOICE_READ ])
  end

  def stub_invoices
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including({}))
      .to_return(
        status: 200,
        body: fixture.to_json,
        headers: { "Content-Type" => "application/json" }
      )
  end

  def stub_create(status: 201, body: create_fixture)
    stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(
        status: status,
        body: body.to_json,
        headers: { "Content-Type" => "application/json" }
      )
  end

  def page_body
    PageMatchers.page_of(response)
  end

  it "renders the index page contract at the maximum page size" do
    stub_invoices

    expect {
      get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}",
          headers: headers
    }.to within_budgets("billing/invoices/index")

    expect(response).to have_http_status(:ok)
    expect(page_body["component"]).to eq("billing/invoices/index")
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")

    props = page_body.fetch("props")
    expect(props.dig("pagination", "total")).to eq(125)
    expect(props.dig("pagination", "perPage")).to eq(Rafelo::Core::ListQuery.max_per_page)
    expect(props.dig("data", "items").length).to eq(100)
    expect(props.dig("data", "items", 0)).to eq(
      "id" => "inv-1",
      "number" => "INV-1000",
      "customerName" => "Ada",
      "customerEmail" => "customer.1@example.test",
      "status" => "draft",
      "total" => { "minor" => 1250, "currency" => "THB", "exponent" => 2 },
      "issuedOn" => "2026-11-12"
    )
    expect(props.dig("data", "newInvoiceHref")).to eq("/#{locale}/billing/invoices/new")
    expect(props.dig("can", "invoice.create", "allowed")).to be(true)
    expect(props.dig("nav").select { |entry| entry["current"] }.map { |entry| entry["key"] })
      .to eq([ "billing" ])
  end

  it "offers no new invoice link to a read-only viewer" do
    stub_invoices

    get "/#{locale}/billing/invoices", headers: read_headers

    expect(response).to have_http_status(:ok)
    expect(page_body.dig("props", "can", "invoice.create", "allowed")).to be(false)
    expect(page_body.dig("props", "data", "newInvoiceHref")).to eq("/#{locale}/billing/invoices/new")
  end

  it "forbids a viewer without the invoice read permission and calls no upstream" do
    upstream = stub_invoices

    get "/#{locale}/billing/invoices", headers: auth_headers(grants: [])

    expect(response).to have_http_status(:forbidden)
    expect(page_body.dig("props", "data", "code")).to eq("auth.forbidden")
    expect(upstream).not_to have_been_requested
  end

  it "keeps the wire date Gregorian under the Thai locale" do
    stub_invoices

    get "/th/billing/invoices", headers: headers

    expect(response).to have_http_status(:ok)
    expect(page_body["component"]).to eq("billing/invoices/index")
    expect(page_body.dig("props", "app", "locale")).to eq("th")
    expect(page_body.dig("props", "data", "items", 0, "issuedOn")).to eq("2026-11-12")
    expect(page_body.dig("props", "data", "items", 0, "customerEmail"))
      .to eq("customer.1@example.test")
  end

  it "renders the new invoice page contract" do
    expect {
      get "/#{locale}/billing/invoices/new", headers: headers
    }.to within_budgets("billing/invoices/new")

    expect(response).to have_http_status(:ok)
    expect(page_body["component"]).to eq("billing/invoices/new")
    expect(response).to match_page_schema("billing/invoices/new")
    expect(response).to be_within_props_budget("billing/invoices/new")
    expect(response).to have_resolvable_hrefs("billing/invoices/new")
    expect(response).to match_policy_capabilities("billing/invoices/new")
    expect(page_body.dig("props", "meta", "formToken")).to be_present
    expect(page_body.dig("props", "data", "currency")).to eq("code" => "THB", "exponent" => 2)
  end

  it "forbids the new page and create without the invoice create permission and calls no upstream" do
    get "/#{locale}/billing/invoices/new", headers: read_headers
    expect(response).to have_http_status(:forbidden)
    expect(page_body.dig("props", "data", "code")).to eq("auth.forbidden")

    stub_create
    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.00", token: "bad-token" },
         headers: read_headers

    expect(response).to have_http_status(:forbidden)
    expect(page_body.dig("props", "data", "code")).to eq("auth.forbidden")
    expect(a_request(:post, "#{upstream_base_url}/invoices")).not_to have_been_made
    expect(Rafelo::Core::IdempotencyKey.count).to eq(0)
  end

  it "creates through the gateway, redirects to the list with 303, and replays without a second call" do
    get "/#{locale}/billing/invoices/new", headers: headers
    token = page_body.dig("props", "meta", "formToken")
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
      a_request(:post, "#{upstream_base_url}/invoices").with(
        body: {
          customer_name: "Ada",
          status: "open",
          total_minor: 125000,
          currency: "THB"
        }.to_json
      )
    ).to have_been_made.once

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.00", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices")
    expect(a_request(:post, "#{upstream_base_url}/invoices")).to have_been_made.once
  end

  it "redirects back with translated errors next to the fields when the form is invalid" do
    get "/#{locale}/billing/invoices/new", headers: headers
    token = page_body.dig("props", "meta", "formToken")
    stub_create

    post "/#{locale}/billing/invoices",
         params: { customerName: "", status: "void", total: "12.345", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices/new")
    expect(a_request(:post, "#{upstream_base_url}/invoices")).not_to have_been_made

    follow_redirect(headers.fetch("Cookie"))
    expect(response).to have_http_status(:ok)
    errors = page_body.dig("props", "errors")
    expect(errors["customerName"]).to eq(I18n.t("core.errors.fields.blank", locale: locale))
    expect(errors["status"]).to eq(I18n.t("core.errors.fields.invalid", locale: locale))
    expect(errors["total"]).to eq(I18n.t("core.errors.fields.invalid", locale: locale))
  end

  it "maps an upstream 422 to translated field errors and an unknown field to base" do
    get "/#{locale}/billing/invoices/new", headers: headers
    token = page_body.dig("props", "meta", "formToken")
    stub_create(
      status: 422,
      body: { "errors" => { "customer_name" => [ "too_long" ], "mystery" => [ "taken" ] } }
    )

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "paid", total: "10.00", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices/new")

    follow_redirect(headers.fetch("Cookie"))
    errors = page_body.dig("props", "errors")
    expect(errors["customerName"]).to eq(I18n.t("core.errors.fields.too_long", locale: locale))
    expect(errors["base"]).to eq(I18n.t("core.errors.fields.taken", locale: locale))
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "failure").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("create")
  end

  it "redirects back with a base error when the upstream answers 409" do
    get "/#{locale}/billing/invoices/new", headers: headers
    token = page_body.dig("props", "meta", "formToken")
    stub_create(status: 409, body: {})

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "cancelled", total: "10", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices/new")

    follow_redirect(headers.fetch("Cookie"))
    expect(page_body.dig("props", "errors", "base")).to eq(
      I18n.t("core.errors.fields.conflict", locale: locale)
    )
  end
end
