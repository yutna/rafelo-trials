require "rails_helper"

RSpec.describe "billing/invoices", type: :request do
  let(:locale) { I18n.default_locale }
  let(:read_permission) { RafeloTrials::Billing::Permissions::INVOICE_READ }
  let(:delete_permission) { RafeloTrials::Billing::Permissions::INVOICE_DELETE }
  let(:headers) { auth_headers(grants: [ read_permission, delete_permission ]) }
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }

  def index_fixture
    JSON.parse(
      Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json").read
    )
  end

  def stub_invoices(payload = index_fixture)
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including({}))
      .to_return(
        status: 200,
        body: payload.to_json,
        headers: { "Content-Type" => "application/json" }
      )
  end

  def form_token
    get "/en/billing/invoices", headers: headers
    PageMatchers.page_of(response).dig("props", "meta", "formToken")
  end

  it "renders the index page contract at the maximum page size" do
    fixture = index_fixture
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
      "issuedOn" => "2026-01-01",
      "deleteHref" => "/en/billing/invoices/inv-1"
    )
    expect(page.dig("props", "meta", "formToken")).to be_present
    expect(page.dig("props", "can", "invoice.delete")).to eq("allowed" => true, "reason" => nil)
    expect(page.dig("props", "pagination", "total")).to eq(total)
    expect(page.dig("props", "nav").find { |entry| entry["key"] == "billing" }).to include(
      "label" => "Billing",
      "current" => true
    )
  end

  it "renders the page under the Thai locale at the maximum page size with the wire date still Gregorian" do
    fixture = index_fixture
    items = fixture.fetch("items")
    total = fixture.dig("pagination", "total")
    headers = auth_headers(grants: [ read_permission ])
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: { page: "1", per_page: Rafelo::Core::ListQuery.max_per_page.to_s })
      .to_return(
        status: 200,
        body: { items: items, pagination: { total: total } }.to_json,
        headers: { "Content-Type" => "application/json" }
      )

    expect {
      get "/th/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}", headers: headers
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
    expect(page.dig("props", "data", "items").first.fetch("deleteHref")).to eq(
      "/th/billing/invoices/inv-1"
    )
  end

  it "offers delete only to a viewer with billing:invoice:delete" do
    stub_invoices
    read_only = auth_headers(grants: [ read_permission ])

    get "/en/billing/invoices", headers: read_only

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(PageMatchers.page_of(response).dig("props", "can", "invoice.delete"))
      .to eq("allowed" => false, "reason" => "forbidden")
  end

  it "forbids a viewer without the invoice read permission and makes no upstream call" do
    [ [], [ delete_permission ] ].each do |grants|
      denied = auth_headers(grants: grants)

      [ "/en/billing/invoices", "/en/billing" ].each do |path|
        get path, headers: denied

        expect(response).to have_http_status(:forbidden)
        page = PageMatchers.page_of(response)
        expect(page.dig("props", "nav").map { |entry| entry["key"] }).not_to include("billing")
      end
    end

    expect(a_request(:any, /localhost:4000/)).not_to have_been_made
  end

  it "deletes an invoice once with the idempotency claim and replays the redirect" do
    stub_invoices
    token = form_token
    expect(token).to be_present
    stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(status: 204, body: "")

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/en/billing/invoices")
    expect(a_request(:delete, "#{upstream_base_url}/invoices/inv-1")).to have_been_made.once
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("destroy")
    expect(event.upstream_id).to eq("inv-1")

    follow_redirect(headers.fetch("Cookie"))
    expect(PageMatchers.page_of(response).dig("flash", "notice"))
      .to eq(I18n.t("billing.invoices.deleted"))

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/en/billing/invoices")
    expect(a_request(:delete, "#{upstream_base_url}/invoices/inv-1")).to have_been_made.once
  end

  it "forbids a viewer without billing:invoice:delete and makes no upstream call" do
    read_only = auth_headers(grants: [ read_permission ])

    delete "/en/billing/invoices/inv-1", params: { token: "token" }, headers: read_only

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:delete, "#{upstream_base_url}/invoices/inv-1")).not_to have_been_made
    expect(Rafelo::Core::IdempotencyKey.count).to eq(0)
  end

  it "redirects back with a base error when the token is blank or invalid and calls no upstream" do
    stub_invoices

    [ nil, "", "not-a-token" ].each do |token|
      params = token.nil? ? {} : { token: token }
      delete "/en/billing/invoices/inv-1", params: params, headers: headers

      expect(response).to have_http_status(:see_other)
      expect(URI(response.location).path).to eq("/en/billing/invoices")
      follow_redirect(headers.fetch("Cookie"))
      expect(PageMatchers.page_of(response).dig("props", "errors", "base"))
        .to eq(I18n.t("core.idempotency.invalid_token"))
    end

    expect(a_request(:delete, "#{upstream_base_url}/invoices/inv-1")).not_to have_been_made
  end

  it "redirects back with a base error when the upstream rejects the delete" do
    stub_invoices
    token = form_token
    stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(
        status: 422,
        body: { errors: { status: "invalid" } }.to_json,
        headers: { "Content-Type" => "application/json" }
      )

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/en/billing/invoices")
    follow_redirect(headers.fetch("Cookie"))
    expect(PageMatchers.page_of(response).dig("props", "errors", "base"))
      .to eq(I18n.t("core.errors.fields.invalid"))
  end

  it "redirects back with a base error when the upstream conflicts" do
    stub_invoices
    token = form_token
    stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(status: 409, body: "{}", headers: { "Content-Type" => "application/json" })

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/en/billing/invoices")
    follow_redirect(headers.fetch("Cookie"))
    expect(PageMatchers.page_of(response).dig("props", "errors", "base"))
      .to eq(I18n.t("core.errors.fields.conflict"))
  end
end
