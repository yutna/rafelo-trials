require_relative "../rails_helper"

RSpec.describe "Billing invoices", type: :request do
  let(:locale) { I18n.default_locale }
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }

  def page_body
    JSON.parse(response.body[/<script[^>]*data-page="app"[^>]*>(.*?)<\/script>/m, 1])
  end

  def stub_invoices(page: "1", per_page: Rafelo::Core::ListQuery.max_per_page.to_s)
    fixture = JSON.parse(
      Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json").read
    )
    items = fixture.fetch("items")
    total = fixture.dig("pagination", "total")
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: { page: page, per_page: per_page })
      .to_return(status: 200, body: { items: items, pagination: { total: total } }.to_json,
                 headers: { "Content-Type" => "application/json" })
    fixture
  end

  it "renders the index page contract at the maximum page size" do
    fixture = stub_invoices
    headers = auth_headers(grants: [ "billing:invoice:read" ])

    expect {
      get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}", headers: headers
    }.to within_budgets("billing/invoices/index")

    expect(response).to have_http_status(:ok)
    expect(page_body["component"]).to eq("billing/invoices/index")
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page_body.dig("props", "pagination", "total")).to eq(fixture.dig("pagination", "total"))
    expect(page_body.dig("props", "data", "items", 0)).to eq(
      "id" => fixture.fetch("items").first.fetch("id"),
      "number" => fixture.fetch("items").first.fetch("number"),
      "customerName" => fixture.fetch("items").first.dig("customer", "name"),
      "status" => fixture.fetch("items").first.fetch("status"),
      "total" => {
        "minor" => fixture.fetch("items").first.fetch("total_minor"),
        "currency" => fixture.fetch("items").first.fetch("currency"),
        "exponent" => 2
      },
      "issuedOn" => fixture.fetch("items").first.fetch("issued_on")
    )
  end

  it "renders the Thai locale copy and marks the billing module current" do
    stub_invoices(per_page: "25")
    headers = auth_headers(grants: [ "billing:invoice:read" ])

    get "/th/billing/invoices", headers: headers

    expect(response).to have_http_status(:ok)
    expect(page_body.dig("props", "nav").select { |entry| entry["current"] }.map { |entry| entry["key"] })
      .to eq([ "billing" ])
  end

  it "forbids a viewer without the invoice read permission and calls no upstream" do
    headers = auth_headers(grants: [ "example_orders:order:read" ])

    get "/en/billing/invoices", headers: headers

    expect(response).to have_http_status(:forbidden)
    expect(response.body).to include("auth.forbidden")
    expect(a_request(:get, "#{upstream_base_url}/invoices")).not_to have_been_made
  end
end
