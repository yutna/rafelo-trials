require "rails_helper"

RSpec.describe "Billing invoices", type: :request do
  let(:locale) { I18n.default_locale }
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }

  def sign_in_with(grants)
    viewer = Struct.new(:id, :name).new(7, "Ada")
    _, token = Rafelo::Core::Session.start(
      viewer: viewer, access_token: "a", refresh_token: "r",
      access_expires_at: 5.minutes.from_now,
      grants: grants
    )
    { "Cookie" => "session_token=#{token}" }
  end

  def index_fixture
    JSON.parse(Rails.root.join("engines/billing/spec/fixtures/upstream/invoices/index.json").read)
  end

  it "renders the index page contract at the maximum page size" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ ])
    fixture = index_fixture
    items = fixture.fetch("items")
    total = fixture.dig("pagination", "total")
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: { page: "1", per_page: Rafelo::Core::ListQuery.max_per_page.to_s })
      .to_return(status: 200, body: { items: items, pagination: { total: total } }.to_json,
                 headers: { "Content-Type" => "application/json" })

    expect { get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}", headers: headers }
      .to within_budgets("billing/invoices/index")

    page = PageMatchers.page_of(response)
    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page.dig("props", "pagination", "total")).to eq(total)
    expect(page.dig("props", "data", "items").first).to include(
      "number" => "INV-1000",
      "customerName" => "Customer 1",
      "customerEmail" => "customer.1@example.test",
      "status" => "draft",
      "issuedOn" => "2026-01-01",
      "total" => { "minor" => 125_000, "currency" => "THB", "exponent" => 2 }
    )
  end

  it "forbids a viewer without the invoice read grant and calls no upstream" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_CREATE ])

    get "/#{locale}/billing/invoices", headers: headers

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:get, "#{upstream_base_url}/invoices")).not_to have_been_made
  end
end
