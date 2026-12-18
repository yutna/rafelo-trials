require_relative "../rails_helper"

RSpec.describe "billing/invoices", type: :request do
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:grants) { [ "billing:invoice:read", "billing:invoice:delete" ] }
  let(:headers) { auth_headers(grants: grants) }
  let(:read_headers) { auth_headers(grants: [ "billing:invoice:read" ]) }
  let(:create_headers) { auth_headers(grants: grants + [ "billing:invoice:create" ]) }
  let(:fixture_path) do
    Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json")
  end
  let(:fixture) { JSON.parse(fixture_path.read) }
  let(:create_fixture_path) do
    Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/create.json")
  end
  let(:create_fixture) { JSON.parse(create_fixture_path.read) }

  def stub_invoices(body: fixture)
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including({}))
      .to_return(status: 200, body: body.to_json, headers: { "Content-Type" => "application/json" })
  end

  def stub_create_invoice(status: 201, body: create_fixture)
    stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(status: status, body: body.to_json, headers: { "Content-Type" => "application/json" })
  end

  def form_token
    get "/en/billing/invoices", headers: headers
    expect(response).to have_http_status(:ok)
    PageMatchers.page_of(response).dig("props", "meta", "formToken")
  end

  def new_form_token(headers)
    get "/en/billing/invoices/new", headers: headers
    PageMatchers.page_of(response).dig("props", "meta", "formToken")
  end

  def create_params(token)
    { customerName: "Ada", status: "open", total: "125.50", token: token }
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
    expect(props.dig("can", "invoice.create", "allowed")).to be(false)
  end

  it "offers no delete capability to a read-only viewer" do
    stub_invoices

    get "/en/billing/invoices", headers: read_headers

    expect(response).to have_http_status(:ok)
    expect(PageMatchers.page_of(response).dig("props", "can", "invoice.delete", "allowed")).to be(false)
  end

  it "offers the new invoice link only to a viewer with billing:invoice:create" do
    stub_invoices(body: { "items" => [], "pagination" => { "total" => 0 } })

    get "/en/billing/invoices", headers: read_headers
    props = PageMatchers.page_of(response).fetch("props")
    expect(props.dig("data", "newHref")).to eq("/en/billing/invoices/new")
    expect(props.dig("can", "invoice.create", "allowed")).to be(false)

    get "/en/billing/invoices", headers: create_headers
    props = PageMatchers.page_of(response).fetch("props")
    expect(props.dig("data", "newHref")).to eq("/en/billing/invoices/new")
    expect(props.dig("can", "invoice.create", "allowed")).to be(true)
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

  it "renders the new invoice page contract with a form token" do
    expect {
      get "/en/billing/invoices/new", headers: create_headers
    }.to within_budgets("billing/invoices/new")

    expect(response).to have_http_status(:ok)
    expect(PageMatchers.page_of(response).fetch("component")).to eq("billing/invoices/new")
    expect(response).to match_page_schema("billing/invoices/new")
    expect(response).to be_within_props_budget("billing/invoices/new")
    expect(response).to have_resolvable_hrefs("billing/invoices/new")
    expect(response).to match_policy_capabilities("billing/invoices/new")

    props = PageMatchers.page_of(response).fetch("props")
    expect(props.dig("meta", "formToken")).to be_present
    expect(props.dig("data", "createHref")).to eq("/en/billing/invoices")
    expect(props.dig("data", "indexHref")).to eq("/en/billing/invoices")
  end

  it "creates an invoice through the gateway, redirects to the list, and replays without a second call" do
    token = new_form_token(create_headers)
    stub_create_invoice

    post "/en/billing/invoices", params: create_params(token), headers: create_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/en/billing/invoices")
    expect(flash[:notice]).to eq("Invoice INV-1101 created.")
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    expect(
      a_request(:post, "#{upstream_base_url}/invoices")
        .with(body: { customer_name: "Ada", status: "open", total_minor: 12_550, currency: "THB" }.to_json)
    ).to have_been_made.once
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("create")
    expect(event.upstream_id).to eq("inv-101")

    post "/en/billing/invoices", params: create_params(token), headers: create_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/en/billing/invoices")
    expect(a_request(:post, "#{upstream_base_url}/invoices")).to have_been_made.once
  end

  it "redirects back with translated errors next to the fields when the form is invalid" do
    post "/en/billing/invoices",
         params: { customerName: "", status: "bogus", total: "not-a-total", token: "bad-token" },
         headers: create_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/en/billing/invoices/new")
    expect(a_request(:post, "#{upstream_base_url}/invoices")).not_to have_been_made

    follow_redirect(create_headers.fetch("Cookie"))

    expect(response).to have_http_status(:ok)
    errors = PageMatchers.page_of(response).dig("props", "errors")
    expect(errors).to include(
      "customerName" => "can't be blank",
      "status" => "is not valid",
      "total" => "is not valid"
    )
  end

  it "renders translated validation errors in Thai" do
    get "/th/billing/invoices/new", headers: create_headers
    token = PageMatchers.page_of(response).dig("props", "meta", "formToken")

    post "/th/billing/invoices",
         params: { customerName: "", status: "bogus", total: "", token: token },
         headers: create_headers
    follow_redirect(create_headers.fetch("Cookie"))

    errors = PageMatchers.page_of(response).dig("props", "errors")
    expect(errors).to include(
      "customerName" => "ห้ามเว้นว่าง",
      "status" => "ไม่ถูกต้อง",
      "total" => "ห้ามเว้นว่าง"
    )
  end

  it "redirects back with translated upstream field errors" do
    token = new_form_token(create_headers)
    stub_create_invoice(
      status: 422,
      body: { "errors" => { "customer_name" => [ "taken" ], "total_minor" => [ "invalid" ], "mystery" => [ "taken" ] } }
    )

    post "/en/billing/invoices", params: create_params(token), headers: create_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/en/billing/invoices/new")
    follow_redirect(create_headers.fetch("Cookie"))

    errors = PageMatchers.page_of(response).dig("props", "errors")
    expect(errors).to include(
      "customerName" => "has already been taken",
      "total" => "is not valid",
      "base" => "has already been taken"
    )
  end

  it "redirects back with a conflict message when the upstream answers 409" do
    token = new_form_token(create_headers)
    stub_create_invoice(status: 409, body: {})

    post "/en/billing/invoices", params: create_params(token), headers: create_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/en/billing/invoices/new")
    follow_redirect(create_headers.fetch("Cookie"))

    expect(PageMatchers.page_of(response).dig("props", "errors", "base"))
      .to eq("The record changed since you opened it.")
  end

  it "forbids a viewer without billing:invoice:create and calls no upstream" do
    get "/en/billing/invoices/new", headers: read_headers
    expect(response).to have_http_status(:forbidden)

    post "/en/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "125.50", token: "bad-token" },
         headers: read_headers
    expect(response).to have_http_status(:forbidden)
    expect(a_request(:post, "#{upstream_base_url}/invoices")).not_to have_been_made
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
