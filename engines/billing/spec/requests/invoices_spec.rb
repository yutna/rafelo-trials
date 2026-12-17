require "rails_helper"

RSpec.describe "Billing invoices", type: :request do
  let(:locale) { I18n.default_locale }
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:fixture) do
    JSON.parse(
      Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json").read
    )
  end
  let(:read_headers) do
    auth_headers(grants: [ RafeloTrials::Billing::Permissions::INVOICE_READ ])
  end
  let(:headers) do
    auth_headers(grants: [
      RafeloTrials::Billing::Permissions::INVOICE_READ,
      RafeloTrials::Billing::Permissions::INVOICE_DELETE
    ])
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

  def page_body
    PageMatchers.page_of(response)
  end

  def form_token
    get "/#{locale}/billing/invoices", headers: headers
    expect(response).to have_http_status(:ok)
    page_body.dig("props", "meta", "formToken")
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
      "status" => "draft",
      "total" => { "minor" => 1250, "currency" => "THB", "exponent" => 2 },
      "issuedOn" => "2026-11-12",
      "deleteHref" => "/#{locale}/billing/invoices/inv-1"
    )
    expect(props.dig("can", "invoice.delete", "allowed")).to be(true)
    expect(props.dig("meta", "formToken")).to be_present
    expect(props.dig("nav").select { |entry| entry["current"] }.map { |entry| entry["key"] })
      .to eq([ "billing" ])
  end

  it "does not allow delete for a viewer with only the read permission" do
    stub_invoices

    get "/#{locale}/billing/invoices", headers: read_headers

    expect(response).to have_http_status(:ok)
    expect(page_body.dig("props", "can", "invoice.delete")).to eq(
      "allowed" => false, "reason" => "forbidden"
    )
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
  end

  it "deletes an invoice, returns to the list with its query and shows a notice" do
    stub_invoices
    token = form_token
    upstream = stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(status: 204, body: "")

    delete "/#{locale}/billing/invoices/inv-1",
      params: { token: token, page: 2, per_page: 25, status: "draft" },
      headers: headers

    expect(response).to have_http_status(:see_other)
    uri = URI(response.location)
    expect(uri.path).to eq("/#{locale}/billing/invoices")
    expect(Rack::Utils.parse_query(uri.query)).to eq("page" => "2", "status" => "draft")
    expect(upstream).to have_been_requested.once

    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.action).to eq("destroy")
    expect(event.upstream_id).to eq("inv-1")

    follow_redirect(headers.fetch("Cookie"))
    expect(page_body.dig("flash", "notice")).to eq("Invoice deleted.")
  end

  it "replays a repeated delete token without calling the upstream again" do
    stub_invoices
    token = form_token
    upstream = stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(status: 204, body: "")

    delete "/#{locale}/billing/invoices/inv-1", params: { token: token }, headers: headers
    expect(response).to have_http_status(:see_other)
    first_location = response.location

    delete "/#{locale}/billing/invoices/inv-1", params: { token: token }, headers: headers
    expect(response).to have_http_status(:see_other)
    expect(response.location).to eq(first_location)
    expect(upstream).to have_been_requested.once
  end

  it "forbids a viewer without the delete permission and calls no upstream" do
    upstream = stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(status: 204, body: "")

    delete "/#{locale}/billing/invoices/inv-1",
      params: { token: "any" },
      headers: read_headers

    expect(response).to have_http_status(:forbidden)
    expect(page_body.dig("props", "data", "code")).to eq("auth.forbidden")
    expect(upstream).not_to have_been_requested
  end

  it "redirects an upstream conflict back to the list with a translated base error" do
    stub_invoices
    token = form_token
    stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(
        status: 409,
        body: { error: { code: "resource.conflict" } }.to_json,
        headers: { "Content-Type" => "application/json" }
      )

    delete "/#{locale}/billing/invoices/inv-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/#{locale}/billing/invoices")
    follow_redirect(headers.fetch("Cookie"))
    expect(page_body.dig("props", "errors", "base")).to eq("The record changed since you opened it.")
  end

  it "redirects an upstream validation failure back to the list with a base error" do
    stub_invoices
    token = form_token
    stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(
        status: 422,
        body: { errors: { status: "invalid" } }.to_json,
        headers: { "Content-Type" => "application/json" }
      )

    delete "/#{locale}/billing/invoices/inv-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/#{locale}/billing/invoices")
    follow_redirect(headers.fetch("Cookie"))
    expect(page_body.dig("props", "errors", "base")).to eq("is not valid")
  end
end
