require "rails_helper"

RSpec.describe "Billing invoices", type: :request do
  let(:locale) { I18n.default_locale }
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:fixture) do
    JSON.parse(
      Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json").read
    )
  end
  let(:headers) { auth_headers(grants: [ RafeloTrials::Billing::Permissions::INVOICE_READ ]) }

  def stub_invoices
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including({}))
      .to_return(
        status: 200,
        body: fixture.to_json,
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
    expect(props.dig("nav").select { |entry| entry["current"] }.map { |entry| entry["key"] })
      .to eq([ "billing" ])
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
end
