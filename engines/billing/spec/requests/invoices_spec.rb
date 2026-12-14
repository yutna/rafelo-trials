require_relative "../rails_helper"

RSpec.describe "Billing invoices", type: :request do
  let(:locale) { I18n.default_locale }
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:headers) { auth_headers(grants: [ "billing:invoice:read" ]) }
  let(:fixture) do
    JSON.parse(Rails.root.join("engines/billing/spec/fixtures/upstream/invoices/index.json").read)
  end

  def stub_invoice_index(page: "1", per_page: Rafelo::Core::ListQuery.max_per_page.to_s)
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: { page: page, per_page: per_page })
      .to_return(
        status: 200,
        body: fixture.slice("items", "pagination").to_json,
        headers: { "Content-Type" => "application/json" }
      )
  end

  def page_body
    PageMatchers.page_of(response)
  end

  it "renders the index page contract at the maximum page size" do
    stub_invoice_index

    expect do
      get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}", headers: headers
    end.to within_budgets("billing/invoices/index")

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page_body.dig("props", "pagination", "total")).to eq(125)
    expect(page_body.dig("props", "data", "items").first).to eq(
      "id" => "inv-1",
      "number" => "INV-2026-0001",
      "customerName" => "Ada Lovelace",
      "customerEmail" => "ada@example.test",
      "status" => "draft",
      "total" => { "minor" => 125_000, "currency" => "THB", "exponent" => 2 },
      "issuedOn" => "2026-01-01"
    )
  end

  it "asks the upstream for the requested page" do
    stub_invoice_index(page: "2", per_page: "50")

    get "/#{locale}/billing/invoices?page=2&per_page=50", headers: headers

    expect(response).to have_http_status(:ok)
    expect(page_body.dig("props", "pagination")).to include(
      "page" => 2, "perPage" => 50, "total" => 125
    )
  end

  it "denies a viewer without the invoice read grant and calls no upstream" do
    get "/#{locale}/billing/invoices", headers: auth_headers(grants: [ "billing:invoice:create" ])

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:any, /invoices/)).not_to have_been_made
  end

  it "links billing in the navigation only for a viewer who may read invoices" do
    get "/#{locale}", headers: headers
    entry = page_body.dig("props", "nav").find { |item| item["key"] == "billing" }
    expect(entry.fetch("path")).to eq("/#{locale}/billing/")

    get "/#{locale}", headers: auth_headers(grants: [ "example_orders:order:read" ])
    expect(page_body.dig("props", "nav").map { |item| item["key"] }).not_to include("billing")
  end
end
