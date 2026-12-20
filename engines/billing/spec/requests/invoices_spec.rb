require "rails_helper"

RSpec.describe "billing/invoices", type: :request do
  let(:locale) { I18n.default_locale }
  let(:read_permission) { RafeloTrials::Billing::Permissions::INVOICE_READ }
  let(:delete_permission) { RafeloTrials::Billing::Permissions::INVOICE_DELETE }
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

  def form_token(grants)
    stub_invoices
    get "/en/billing/invoices", headers: grants
    expect(response).to have_http_status(:ok)
    PageMatchers.page_of(response).dig("props", "meta", "formToken")
  end

  def json_headers
    { "Content-Type" => "application/json" }
  end

  it "renders the index page contract at the maximum page size" do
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
      "deleteHref" => "/en/billing/invoices/inv-1?direction=asc&page=1&per_page=100"
    )
    expect(page.dig("props", "meta", "formToken")).to be_present
    expect(page.dig("props", "can", "invoice.delete")).to eq(
      "allowed" => false, "reason" => "forbidden"
    )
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

  it "exposes the delete capability and row href with the list query preserved" do
    headers = auth_headers(grants: [ read_permission, delete_permission ])
    stub_invoices

    get "/en/billing/invoices?page=2&per_page=25&sort=number&direction=desc", headers: headers

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    page = PageMatchers.page_of(response)
    expect(page.dig("props", "can", "invoice.delete")).to eq(
      "allowed" => true, "reason" => nil
    )
    expect(page.dig("props", "meta", "formToken")).to be_present
    delete_href = page.dig("props", "data", "items", 0, "deleteHref")
    uri = URI.parse(delete_href)
    expect(uri.path).to eq("/en/billing/invoices/inv-1")
    expect(Rack::Utils.parse_query(uri.query)).to eq(
      "direction" => "desc",
      "page" => "2",
      "per_page" => "25",
      "sort" => "number"
    )
  end

  it "deletes an invoice with the form token, keeps the list query and audits the write" do
    headers = auth_headers(grants: [ read_permission, delete_permission ])
    token = form_token(headers)
    upstream = stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(status: 204, body: "")
    follow_stub = stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including("page" => "2", "per_page" => "25"))
      .to_return(
        status: 200,
        body: { items: [], pagination: { total: 0 } }.to_json,
        headers: json_headers
      )

    delete "/en/billing/invoices/inv-1?page=2&per_page=25&sort=number&direction=desc",
           params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    location = URI.parse(response.location)
    expect(location.path).to eq("/en/billing/invoices")
    expect(Rack::Utils.parse_query(location.query)).to eq(
      "direction" => "desc",
      "page" => "2",
      "per_page" => "25",
      "sort" => "number"
    )
    expect(upstream).to have_been_requested.once
    expect(follow_stub).not_to have_been_requested
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    expect(Rafelo::Core::IdempotencyKey.last.status).to eq("succeeded")
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("destroy")
    expect(event.upstream_id).to eq("inv-1")

    follow_redirect(headers.fetch("Cookie"))
    expect(response).to have_http_status(:ok)
    expect(follow_stub).to have_been_requested.once
    page = PageMatchers.page_of(response)
    expect(page.dig("flash", "notice")).to eq("Invoice deleted.")
    expect(page.dig("props", "flash")).to be_nil
  end

  it "replays a succeeded delete redirect without calling the upstream again" do
    headers = auth_headers(grants: [ read_permission, delete_permission ])
    token = form_token(headers)
    upstream = stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(status: 204, body: "")

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: headers
    expect(response).to have_http_status(:see_other)
    first_location = response.location

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to eq(first_location)
    expect(upstream).to have_been_requested.once
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    expect(Rafelo::Core::AuditEvent.where(event: "write").count).to eq(1)
  end

  it "refuses a direct delete without the delete grant and makes no upstream call" do
    headers = auth_headers(grants: [ read_permission ])
    token = form_token(headers)
    upstream = stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:forbidden)
    expect(response.body).to include("auth.forbidden")
    expect(upstream).not_to have_been_requested
    expect(Rafelo::Core::IdempotencyKey.count).to eq(0)
  end

  it "refuses a delete with no form token and makes no upstream call" do
    headers = auth_headers(grants: [ read_permission, delete_permission ])
    upstream = stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")

    delete "/en/billing/invoices/inv-1", headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI.parse(response.location).path).to eq("/en/billing/invoices")
    expect(upstream).not_to have_been_requested
    expect(Rafelo::Core::IdempotencyKey.count).to eq(0)
  end

  it "redirects a conflict back to the invoices list with a translated base error" do
    headers = auth_headers(grants: [ read_permission, delete_permission ])
    token = form_token(headers)
    stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(
        status: 409,
        body: { error: { code: "resource.conflict" } }.to_json,
        headers: json_headers
      )
    stub_invoices({ "items" => [], "pagination" => { "total" => 0 } })

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI.parse(response.location).path).to eq("/en/billing/invoices")
    follow_redirect(headers.fetch("Cookie"))
    page = PageMatchers.page_of(response)
    expect(page.dig("props", "errors", "base"))
      .to eq("The invoice changed since you opened it. Reload the page and try again.")
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "failure").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("destroy")
  end

  it "redirects invalid upstream input back to the invoices list with a translated base error" do
    headers = auth_headers(grants: [ read_permission, delete_permission ])
    token = form_token(headers)
    stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(
        status: 422,
        body: { errors: { id: [ "invalid" ] } }.to_json,
        headers: json_headers
      )
    stub_invoices({ "items" => [], "pagination" => { "total" => 0 } })

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI.parse(response.location).path).to eq("/en/billing/invoices")
    follow_redirect(headers.fetch("Cookie"))
    page = PageMatchers.page_of(response)
    expect(page.dig("props", "errors", "base"))
      .to eq("The invoice could not be deleted because the request was not valid.")
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "failure").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("destroy")
  end
end
