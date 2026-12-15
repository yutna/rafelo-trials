require "rails_helper"

RSpec.describe "billing/invoices", type: :request do
  let(:locale) { I18n.default_locale }
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:fixture_body) do
    Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json").read
  end

  def sign_in_with(grants)
    viewer = Struct.new(:id, :name).new(7, "Ada")
    _, token = Rafelo::Core::Session.start(
      viewer: viewer, access_token: "a", refresh_token: "r",
      access_expires_at: 5.minutes.from_now,
      grants: grants
    )
    { "Cookie" => "session_token=#{token}" }
  end

  it "renders the index page contract at the maximum page size" do
    headers = sign_in_with([ "billing:invoice:read" ])
    fixture = JSON.parse(fixture_body)
    items = fixture.fetch("data")
    total = fixture.dig("pagination", "total")
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: { page: "1", per_page: Rafelo::Core::ListQuery.max_per_page.to_s })
      .to_return(status: 200, body: fixture_body,
                 headers: { "Content-Type" => "application/json" })

    expect {
      get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}",
          headers: headers
    }.to within_budgets("billing/invoices/index")

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    page = PageMatchers.page_of(response)
    expect(page["component"]).to eq("billing/invoices/index")
    expect(page.dig("props", "pagination", "total")).to eq(total)
    expect(page.dig("props", "data", "indexHref")).to eq("/#{locale}/billing/invoices")
    expect(page.dig("props", "data", "items", 0)).to eq(
      "id" => "inv_1",
      "number" => "INV-1",
      "customerName" => "Ada",
      "status" => "issued",
      "total" => { "minor" => 1000, "currency" => "THB", "exponent" => 2 },
      "issuedOn" => "2026-01-01"
    )
  end

  it "serves the list from the module root path" do
    headers = sign_in_with([ "billing:invoice:read" ])
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including({}))
      .to_return(status: 200, body: fixture_body,
                 headers: { "Content-Type" => "application/json" })

    get "/#{locale}/billing", headers: headers

    expect(response).to have_http_status(:ok)
    expect(PageMatchers.page_of(response)["component"]).to eq("billing/invoices/index")
    expect(PageMatchers.page_of(response).dig("props", "nav").map { |entry| entry["key"] })
      .to include("billing")
  end

  it "maps a flat customer_name payload" do
    headers = sign_in_with([ "billing:invoice:read" ])
    flat_body = {
      data: [
        {
          id: "inv_9",
          number: "INV-9",
          customer_name: "Grace",
          status: "paid",
          total_minor: 2500,
          currency: "THB",
          issued_on: "2026-02-03"
        }
      ],
      pagination: { total: 1 }
    }.to_json
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including({}))
      .to_return(status: 200, body: flat_body,
                 headers: { "Content-Type" => "application/json" })

    get "/#{locale}/billing/invoices", headers: headers

    expect(response).to have_http_status(:ok)
    expect(PageMatchers.page_of(response).dig("props", "data", "items", 0, "customerName"))
      .to eq("Grace")
  end

  it "denies viewers without the read permission and calls no upstream" do
    headers = sign_in_with([ "billing:invoice:create" ])

    get "/#{locale}/billing/invoices", headers: headers

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:any, /#{Regexp.escape(upstream_base_url)}/)).not_to have_been_made
  end
end
