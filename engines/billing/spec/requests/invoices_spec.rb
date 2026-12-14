require "rails_helper"

RSpec.describe "billing/invoices", type: :request do
  let(:locale) { I18n.default_locale }
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:read_headers) { auth_headers(grants: [ RafeloTrials::Billing::Permissions::INVOICE_READ ]) }

  def fixture_payload
    JSON.parse(Rails.root.join("engines/billing/spec/fixtures/upstream/invoices/index.json").read)
  end

  def page_body
    PageMatchers.page_of(response)
  end

  it "renders the index page contract at the maximum page size" do
    payload = fixture_payload
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including("page" => "1", "per_page" => Rafelo::Core::ListQuery.max_per_page.to_s))
      .to_return(status: 200, body: payload.to_json, headers: { "Content-Type" => "application/json" })

    expect do
      get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}", headers: read_headers
    end.to within_budgets("billing/invoices/index")

    expect(response).to have_http_status(:ok)
    expect(page_body["component"]).to eq("billing/invoices/index")
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")

    props = page_body.fetch("props")
    expect(props.dig("pagination", "total")).to eq(payload.dig("pagination", "total"))
    expect(props.dig("data", "items", 0)).to include(
      "id" => "inv_1",
      "number" => "INV-1000",
      "customerName" => "Ada Lovelace",
      "status" => "draft",
      "issuedOn" => "2026-01-01"
    )
    expect(props.dig("data", "items", 0, "total")).to eq(
      "minor" => 125_000,
      "currency" => "THB",
      "exponent" => 2
    )
    current_nav = props.fetch("nav").select { |entry| entry["current"] }.map { |entry| entry["key"] }
    expect(current_nav).to eq([ "billing" ])
  end

  it "renders an empty invoice list" do
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including({}))
      .to_return(
        status: 200,
        body: {
          data: [],
          pagination: { kind: "offset", page: 1, perPage: 25, total: 0, pageCount: 0 }
        }.to_json,
        headers: { "Content-Type" => "application/json" }
      )

    get "/#{locale}/billing/invoices", headers: read_headers

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page_body.dig("props", "data", "items")).to eq([])
    expect(page_body.dig("props", "pagination", "total")).to eq(0)
  end

  it "denies a viewer without the invoice read permission without calling the upstream" do
    [ [], [ "billing:invoice:create" ] ].each do |grants|
      get "/#{locale}/billing/invoices", headers: auth_headers(grants: grants)

      expect(response).to have_http_status(:forbidden)
      expect(page_body.dig("props", "nav").map { |entry| entry["key"] }).not_to include("billing")
    end

    expect(a_request(:any, /#{Regexp.escape(upstream_base_url)}/)).not_to have_been_made
  end
end
