require_relative "../rails_helper"

RSpec.describe "billing/invoices", type: :request do
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:grants) { [ "billing:invoice:read", "billing:invoice:delete" ] }
  let(:headers) { auth_headers(grants: grants) }
  let(:read_headers) { auth_headers(grants: [ "billing:invoice:read" ]) }
  let(:fixture_path) do
    Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json")
  end
  let(:fixture) { JSON.parse(fixture_path.read) }

  def stub_invoices(body: fixture)
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including({}))
      .to_return(status: 200, body: body.to_json, headers: { "Content-Type" => "application/json" })
  end

  def form_token
    get "/en/billing/invoices", headers: headers
    expect(response).to have_http_status(:ok)
    PageMatchers.page_of(response).dig("props", "meta", "formToken")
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
      "issuedOn" => "2026-01-01",
      "deleteHref" => "/en/billing/invoices/inv-1"
    )
    expect(props.dig("meta", "formToken")).to be_present
    expect(props.dig("can", "invoice.delete", "allowed")).to be(true)
  end

  it "offers no delete capability to a read-only viewer" do
    stub_invoices

    get "/en/billing/invoices", headers: read_headers

    expect(response).to have_http_status(:ok)
    expect(PageMatchers.page_of(response).dig("props", "can", "invoice.delete", "allowed")).to be(false)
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

  it "deletes an invoice, returns to the list with its query and shows a notice" do
    stub_invoices
    token = form_token
    upstream = stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(status: 204, body: "")

    delete "/en/billing/invoices/inv-1",
      params: { token: token, page: 2, per_page: 25, sort: "number", direction: "desc" },
      headers: headers

    expect(response).to have_http_status(:see_other)
    uri = URI(response.location)
    expect(uri.path).to eq("/en/billing/invoices")
    expect(Rack::Utils.parse_query(uri.query)).to eq(
      "page" => "2",
      "sort" => "number",
      "direction" => "desc"
    )
    expect(upstream).to have_been_requested.once

    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.action).to eq("destroy")
    expect(event.upstream_id).to eq("inv-1")

    follow_redirect(headers.fetch("Cookie"))
    expect(PageMatchers.page_of(response).dig("flash", "notice")).to eq("Invoice deleted.")
  end

  it "replays a repeated delete token without calling the upstream again" do
    stub_invoices
    token = form_token
    upstream = stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(status: 204, body: "")

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: headers
    expect(response).to have_http_status(:see_other)
    first_location = response.location

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: headers
    expect(response).to have_http_status(:see_other)
    expect(response.location).to eq(first_location)
    expect(upstream).to have_been_requested.once
  end

  it "forbids a viewer without the delete permission and calls no upstream" do
    upstream = stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(status: 204, body: "")

    delete "/en/billing/invoices/inv-1",
      params: { token: "any" },
      headers: read_headers

    expect(response).to have_http_status(:forbidden)
    expect(PageMatchers.page_of(response).dig("props", "data", "code")).to eq("auth.forbidden")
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

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/en/billing/invoices")
    follow_redirect(headers.fetch("Cookie"))
    expect(PageMatchers.page_of(response).dig("props", "errors", "base")).to eq(
      "The record changed since you opened it."
    )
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

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/en/billing/invoices")
    follow_redirect(headers.fetch("Cookie"))
    expect(PageMatchers.page_of(response).dig("props", "errors", "base")).to eq("is not valid")
  end
end
