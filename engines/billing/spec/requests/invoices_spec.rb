require_relative "../rails_helper"

RSpec.describe "billing/invoices", type: :request do
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:grants) { [ "billing:invoice:read" ] }
  let(:headers) { auth_headers(grants: grants) }
  let(:fixture_path) do
    Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json")
  end
  let(:fixture) { JSON.parse(fixture_path.read) }

  def stub_invoices(body: fixture, query: hash_including("page" => "1"))
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: query)
      .to_return(status: 200, body: body.to_json, headers: { "Content-Type" => "application/json" })
  end

  it "renders the index page contract at the maximum page size" do
    stub_invoices

    expect {
      get "/en/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}", headers: headers
    }.to within_budgets("billing/invoices/index")

    expect(response).to have_http_status(:ok)
    expect(PageMatchers.page_of(response).fetch("component")).to eq("billing/invoices/index")
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")

    props = PageMatchers.page_of(response).fetch("props")
    expect(props.dig("pagination", "total")).to eq(125)
    expect(props.dig("data", "items").length).to eq(Rafelo::Core::ListQuery.max_per_page)
    expect(props.dig("data", "items", 0)).to eq(
      "id" => "inv-1",
      "number" => "INV-1000",
      "customerName" => "Ada",
      "customerEmail" => "ada@example.test",
      "status" => "draft",
      "total" => { "minor" => 10_000, "currency" => "THB", "exponent" => 2 },
      "issuedOn" => "2026-01-01"
    )
  end

  it "renders the invoice list in Thai while keeping Gregorian wire dates" do
    single = {
      "items" => [ fixture.fetch("items").first ],
      "pagination" => { "total" => 1 }
    }
    stub_invoices(body: single)

    get "/th/billing/invoices", headers: headers

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    props = PageMatchers.page_of(response).fetch("props")
    expect(props.dig("data", "items", 0)).to include(
      "number" => "INV-1000",
      "customerName" => "Ada",
      "customerEmail" => "ada@example.test",
      "issuedOn" => "2026-01-01"
    )
  end

  it "renders the empty list" do
    stub_invoices(body: { "items" => [], "pagination" => { "total" => 0 } })

    get "/en/billing/invoices", headers: headers

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    props = PageMatchers.page_of(response).fetch("props")
    expect(props.dig("data", "items")).to eq([])
    expect(props.dig("pagination", "total")).to eq(0)
  end

  it "forbids a viewer without billing:invoice:read and calls no upstream" do
    forbidden = auth_headers(grants: [ "billing:invoice:create" ])

    get "/en/billing/invoices", headers: forbidden

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:get, "#{upstream_base_url}/invoices")).not_to have_been_made
  end
end
