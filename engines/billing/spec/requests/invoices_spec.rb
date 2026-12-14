require "rails_helper"

RSpec.describe "Billing invoices", type: :request do
  let(:locale) { I18n.default_locale }
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:grants) { [ RafeloTrials::Billing::Permissions::INVOICE_READ ] }

  def index_fixture
    JSON.parse(Rails.root.join("engines/billing/spec/fixtures/upstream/invoices/index.json").read)
  end

  def stub_invoices(fixture)
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: { page: "1", per_page: Rafelo::Core::ListQuery.max_per_page.to_s })
      .to_return(status: 200, body: fixture.to_json, headers: { "Content-Type" => "application/json" })
  end

  it "renders the index page contract at the maximum page size" do
    fixture = index_fixture
    stub_invoices(fixture)

    expect {
      get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}",
          headers: auth_headers(grants: grants)
    }.to within_budgets("billing/invoices/index")

    page = PageMatchers.page_of(response)
    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page.dig("props", "pagination", "total")).to eq(fixture.dig("pagination", "total"))
    expect(page.dig("props", "data", "items").first).to eq(
      "id" => "invoice-1",
      "number" => "INV-1000",
      "customerName" => "Ada",
      "customerEmail" => "ada@example.test",
      "status" => "draft",
      "total" => { "minor" => 125_000, "currency" => "THB", "exponent" => 2 },
      "issuedOn" => "2026-01-01"
    )
  end

  it "forbids a viewer without the invoice read grant and calls no upstream" do
    get "/#{locale}/billing/invoices",
        headers: auth_headers(grants: [ RafeloTrials::Billing::Permissions::WIDGETS_READ ])

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:get, "#{upstream_base_url}/invoices")).not_to have_been_made
  end
end
