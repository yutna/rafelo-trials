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
  let(:delete_headers) do
    auth_headers(
      grants: [
        RafeloTrials::Billing::Permissions::INVOICE_READ,
        RafeloTrials::Billing::Permissions::INVOICE_DELETE
      ]
    )
  end

  def stub_invoices
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including({}))
      .to_return(
        status: 200,
        body: fixture.to_json,
        headers: { "Content-Type" => "application/json" }
      )
  end

  def stub_invoice_delete(id: "invoice-1", status: 204)
    stub_request(:delete, "#{upstream_base_url}/invoices/#{id}")
      .to_return(status: status, body: "", headers: {})
  end

  def page_props
    PageMatchers.page_of(response).fetch("props")
  end

  def form_token(headers)
    stub_invoices
    get "/#{locale}/billing/invoices", headers: headers
    page_props.dig("meta", "formToken")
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
    expect(page_props.dig("meta", "formToken")).to be_present
    items = page_props.dig("data", "items")
    expect(items.length).to eq(max_per_page)
    expect(items.first).to eq(
      "id" => "invoice-1",
      "number" => "INV-1001",
      "customerName" => "Ada",
      "customerEmail" => "ada@example.com",
      "status" => "open",
      "total" => { "minor" => 125_000, "currency" => "THB", "exponent" => 2 },
      "issuedOn" => "2026-11-12",
      "deleteHref" => "/#{locale}/billing/invoices/invoice-1"
    )
  end

  it "exposes the delete capability only to a viewer who may delete invoices" do
    stub_invoices

    get "/#{locale}/billing/invoices", headers: read_headers
    expect(response).to have_http_status(:ok)
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page_props.dig("can", "invoice.delete")).to eq(
      "allowed" => false,
      "reason" => "forbidden"
    )

    get "/#{locale}/billing/invoices", headers: delete_headers
    expect(response).to have_http_status(:ok)
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page_props.dig("can", "invoice.delete")).to eq(
      "allowed" => true,
      "reason" => nil
    )
  end

  it "keeps the wire issue date Gregorian in Thai" do
    stub_invoices

    get "/th/billing/invoices?per_page=#{max_per_page}", headers: read_headers

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(page_props.dig("data", "items", 0, "customerEmail")).to eq("ada@example.com")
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

  it "deletes an invoice with the idempotency claim and replays without a second call" do
    token = form_token(delete_headers)
    stub_invoice_delete

    delete "/#{locale}/billing/invoices/invoice-1", params: { token: token }, headers: delete_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices")
    expect(flash[:notice]).to eq(I18n.t("billing.invoices.deleted"))
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("destroy")
    expect(event.upstream_id).to eq("invoice-1")

    delete "/#{locale}/billing/invoices/invoice-1", params: { token: token }, headers: delete_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices")
    expect(a_request(:delete, "#{upstream_base_url}/invoices/invoice-1")).to have_been_made.once
  end

  it "answers 403 without calling the upstream when the viewer may not delete invoices" do
    delete "/#{locale}/billing/invoices/invoice-1", params: { token: "token" }, headers: read_headers

    expect(response).to have_http_status(:forbidden)
    expect(Rafelo::Core::IdempotencyKey.count).to eq(0)
    expect(a_request(:delete, "#{upstream_base_url}/invoices/invoice-1")).not_to have_been_made
  end

  it "redirects back with a base error when the token is invalid" do
    stub_invoices

    delete "/#{locale}/billing/invoices/invoice-1", params: { token: "bad-token" }, headers: delete_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices")
    follow_redirect(delete_headers.fetch("Cookie"))
    expect(page_props.dig("errors", "base")).to include("not valid")
    expect(Rafelo::Core::IdempotencyKey.count).to eq(0)
    expect(a_request(:delete, "#{upstream_base_url}/invoices/invoice-1")).not_to have_been_made
  end

  it "redirects back with a conflict message when the upstream answers 409" do
    token = form_token(delete_headers)
    stub_invoice_delete(status: 409)
    stub_invoices

    delete "/#{locale}/billing/invoices/invoice-1", params: { token: token }, headers: delete_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices")
    follow_redirect(delete_headers.fetch("Cookie"))
    expect(page_props.dig("errors", "base")).to eq("The record changed since you opened it.")
  end

  it "answers 404 for a delete id with an encoded delimiter and calls no upstream" do
    [ "invoice-1%2Fnotes", "invoice-1%3Fx%3Dy" ].each do |id|
      token = form_token(delete_headers)
      delete "/#{locale}/billing/invoices/#{id}", params: { token: token }, headers: delete_headers
      expect(response).to have_http_status(:not_found)
    end
    expect(a_request(:any, /%2F|%3F/i)).not_to have_been_made
  end
end
