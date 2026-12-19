require_relative "../rails_helper"

RSpec.describe "Billing invoices", type: :request do
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:headers) { auth_headers(grants: [ "billing:invoice:read" ]) }
  let(:fixture) do
    JSON.parse(
      Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json").read
    )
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
    nav_entry = page.dig("props", "nav").find { |entry| entry["key"] == "billing" }
    expect(nav_entry["path"]).to eq("/en/billing/")
    expect(nav_entry["current"]).to be(true)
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
    forbidden_headers = auth_headers(grants: [ "billing:invoice:create" ])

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
end
