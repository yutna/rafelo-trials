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

  def page_body
    JSON.parse(response.body[/<script[^>]*data-page="app"[^>]*>(.*?)<\/script>/m, 1])
  end

  def stub_index
    fixture = index_fixture
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including({}))
      .to_return(
        status: 200,
        body: { items: fixture.fetch("items"), pagination: { total: fixture.dig("pagination", "total") } }.to_json,
        headers: { "Content-Type" => "application/json" }
      )
  end

  it "renders the index page contract at the maximum page size" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ,
                             RafeloTrials::Billing::Permissions::INVOICE_DELETE ])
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
    expect(page.dig("props", "meta", "formToken")).to be_present
    expect(page.dig("props", "can", "invoice.delete")).to eq({ "allowed" => true, "reason" => nil })
    expect(page.dig("props", "data", "items").first).to include(
      "number" => "INV-1000",
      "customerName" => "Customer 1",
      "customerEmail" => "customer.1@example.test",
      "status" => "draft",
      "issuedOn" => "2026-01-01",
      "deleteHref" => "/#{locale}/billing/invoices/invoice-1",
      "total" => { "minor" => 125_000, "currency" => "THB", "exponent" => 2 }
    )
  end

  it "offers no delete capability to a read-only viewer yet keeps the row href" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ ])
    stub_index

    get "/#{locale}/billing/invoices", headers: headers

    expect(response).to have_http_status(:ok)
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page_body.dig("props", "can", "invoice.delete"))
      .to eq("allowed" => false, "reason" => "forbidden")
    expect(page_body.dig("props", "data", "items").first["deleteHref"])
      .to eq("/#{locale}/billing/invoices/invoice-1")
  end

  it "deletes an invoice with the idempotency claim, audits it, and replays without a second call" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ,
                             RafeloTrials::Billing::Permissions::INVOICE_DELETE ])
    stub_index
    get "/#{locale}/billing/invoices", headers: headers
    token = page_body.dig("props", "meta", "formToken")
    stub_request(:delete, "#{upstream_base_url}/invoices/invoice-1")
      .to_return(status: 204, body: "")

    delete "/#{locale}/billing/invoices/invoice-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices")
    expect(a_request(:delete, "#{upstream_base_url}/invoices/invoice-1")).to have_been_made.once
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("destroy")

    follow_redirect(headers.fetch("Cookie"))

    expect(page_body.dig("flash", "notice")).to eq("Invoice deleted.")
    expect(page_body.dig("props")).not_to have_key("flash")

    delete "/#{locale}/billing/invoices/invoice-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(a_request(:delete, "#{upstream_base_url}/invoices/invoice-1")).to have_been_made.once
  end

  it "redirects a delete without a valid form token without calling the upstream" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ,
                             RafeloTrials::Billing::Permissions::INVOICE_DELETE ])
    stub_index

    delete "/#{locale}/billing/invoices/invoice-1", headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices")
    expect(a_request(:delete, "#{upstream_base_url}/invoices/invoice-1")).not_to have_been_made
    follow_redirect(headers.fetch("Cookie"))
    expect(page_body.dig("props", "errors", "base")).to eq(
      "The form token is not valid. Reload the page and try again."
    )
  end

  it "forbids a delete without the invoice delete grant and calls no upstream" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ ])

    delete "/#{locale}/billing/invoices/invoice-1", headers: headers

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:delete, "#{upstream_base_url}/invoices/invoice-1")).not_to have_been_made
  end

  it "forbids a viewer without the invoice read grant and calls no upstream" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_CREATE ])

    get "/#{locale}/billing/invoices", headers: headers

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:get, "#{upstream_base_url}/invoices")).not_to have_been_made
  end
end
