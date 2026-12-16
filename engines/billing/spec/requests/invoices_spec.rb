require "rails_helper"

RSpec.describe "billing/invoices", type: :request do
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:read_headers) do
    auth_headers(grants: [ RafeloTrials::Billing::Permissions::INVOICE_READ ])
  end

  def stub_invoice_index(fixture: "index.json", query: nil)
    stub = stub_request(:get, "#{upstream_base_url}/invoices")
    stub = stub.with(query: query) if query
    stub.to_return(
      status: 200,
      body: Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices", fixture).read,
      headers: { "Content-Type" => "application/json" }
    )
  end

  it "renders the index page contract at the maximum page size" do
    max = Rafelo::Core::ListQuery.max_per_page
    fixture = JSON.parse(
      Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json").read
    )
    stub_invoice_index(query: { page: "1", per_page: max.to_s })

    expect do
      get "/#{I18n.default_locale}/billing/invoices", params: { per_page: max }, headers: read_headers
    end.to within_budgets("billing/invoices/index")

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")

    props = PageMatchers.page_of(response).fetch("props")
    expect(props.dig("pagination", "total")).to eq(fixture.dig("pagination", "total"))
    first = fixture.fetch("items").first
    expect(props.dig("data", "items").first).to eq(
      "id" => first.fetch("id"),
      "number" => first.fetch("number"),
      "customerName" => first.dig("customer", "name"),
      "customerEmail" => first.fetch("customer_email"),
      "status" => first.fetch("status"),
      "total" => {
        "minor" => first.fetch("total_minor"),
        "currency" => first.fetch("currency"),
        "exponent" => Rafelo::Core::Money.exponent(first.fetch("currency"))
      },
      "issuedOn" => first.fetch("issued_on")
    )
  end

  it "renders in Thai with translated copy" do
    stub_invoice_index(query: { page: "1", per_page: "25" })

    get "/th/billing/invoices", headers: read_headers

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    props = PageMatchers.page_of(response).fetch("props")
    expect(props.dig("app", "locale")).to eq("th")
    expect(props.dig("data", "items", 0, "customerEmail")).to eq("customer.1@example.test")
    expect(props.fetch("nav").map { |entry| entry.fetch("label") }).to include("การเรียกเก็บเงิน")
  end

  it "denies a viewer without the invoice read permission before calling the upstream" do
    stub_invoice_index

    get "/en/billing/invoices", headers: auth_headers(grants: [])

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:get, "#{upstream_base_url}/invoices")).not_to have_been_made
  end
end
