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

  it "answers 403 without calling the upstream when the viewer may not read invoices" do
    headers = auth_headers(grants: [])

    get "/en/billing/invoices", headers: headers

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:any, "#{upstream_base_url}/invoices")).not_to have_been_made
  end
end
