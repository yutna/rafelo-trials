require "rails_helper"

RSpec.describe "billing/invoices", type: :request do
  let(:locale) { I18n.default_locale }
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:fixture_body) do
    Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json").read
  end
  let(:create_fixture_body) do
    Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/create.json").read
  end

  def sign_in_with(grants)
    viewer = Struct.new(:id, :name).new(7, "Ada")
    _, token = Rafelo::Core::Session.start(
      viewer: viewer, access_token: "a", refresh_token: "r",
      access_expires_at: 5.minutes.from_now,
      grants: grants
    )
    { "Cookie" => "session_token=#{token}" }
  end

  def stub_index
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including({}))
      .to_return(status: 200, body: fixture_body,
                 headers: { "Content-Type" => "application/json" })
  end

  def stub_create(status: 201, body: create_fixture_body)
    stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(status: status, body: body,
                 headers: { "Content-Type" => "application/json" })
  end

  def form_token(headers)
    get "/#{locale}/billing/invoices/new", headers: headers
    PageMatchers.page_of(response).dig("props", "meta", "formToken")
  end

  it "renders the index page contract at the maximum page size" do
    headers = sign_in_with([ "billing:invoice:read" ])
    fixture = JSON.parse(fixture_body)
    items = fixture.fetch("data")
    total = fixture.dig("pagination", "total")
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: { page: "1", per_page: Rafelo::Core::ListQuery.max_per_page.to_s })
      .to_return(status: 200, body: fixture_body,
                 headers: { "Content-Type" => "application/json" })

    expect {
      get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}",
          headers: headers
    }.to within_budgets("billing/invoices/index")

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    page = PageMatchers.page_of(response)
    expect(page["component"]).to eq("billing/invoices/index")
    expect(page.dig("props", "pagination", "total")).to eq(total)
    expect(page.dig("props", "data", "indexHref")).to eq("/#{locale}/billing/invoices")
    expect(page.dig("props", "data", "newInvoiceHref")).to eq("/#{locale}/billing/invoices/new")
    expect(page.dig("props", "can", "invoice.create", "allowed")).to be(false)
    expect(page.dig("props", "data", "items", 0)).to eq(
      "id" => "inv_1",
      "number" => "INV-1",
      "customerName" => "Ada",
      "customerEmail" => "customer.1@example.test",
      "status" => "issued",
      "total" => { "minor" => 1000, "currency" => "THB", "exponent" => 2 },
      "issuedOn" => "2026-01-01"
    )
  end

  it "serves the list from the module root path" do
    headers = sign_in_with([ "billing:invoice:read" ])
    stub_index

    get "/#{locale}/billing", headers: headers

    expect(response).to have_http_status(:ok)
    expect(PageMatchers.page_of(response)["component"]).to eq("billing/invoices/index")
    expect(PageMatchers.page_of(response).dig("props", "nav").map { |entry| entry["key"] })
      .to include("billing")
  end

  it "maps a flat customer_name payload" do
    headers = sign_in_with([ "billing:invoice:read" ])
    flat_body = {
      data: [
        {
          id: "inv_9",
          number: "INV-9",
          customer_name: "Grace",
          customer_email: "grace@example.test",
          status: "paid",
          total_minor: 2500,
          currency: "THB",
          issued_on: "2026-02-03"
        }
      ],
      pagination: { total: 1 }
    }.to_json
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including({}))
      .to_return(status: 200, body: flat_body,
                 headers: { "Content-Type" => "application/json" })

    get "/#{locale}/billing/invoices", headers: headers

    expect(response).to have_http_status(:ok)
    item = PageMatchers.page_of(response).dig("props", "data", "items", 0)
    expect(item["customerName"]).to eq("Grace")
    expect(item["customerEmail"]).to eq("grace@example.test")
  end

  it "offers the new invoice link only to a viewer with the invoice create grant" do
    stub_index

    create_headers = sign_in_with([ "billing:invoice:read", "billing:invoice:create" ])
    get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}",
        headers: create_headers
    expect(response).to have_http_status(:ok)
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(PageMatchers.page_of(response).dig("props", "can", "invoice.create", "allowed")).to be(true)

    read_headers = sign_in_with([ "billing:invoice:read" ])
    get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}",
        headers: read_headers
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(PageMatchers.page_of(response).dig("props", "can", "invoice.create", "allowed")).to be(false)
  end

  it "denies viewers without the read permission and calls no upstream" do
    headers = sign_in_with([ "billing:invoice:create" ])

    get "/#{locale}/billing/invoices", headers: headers

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:any, /#{Regexp.escape(upstream_base_url)}/)).not_to have_been_made
  end

  it "renders the new invoice page with the form token and the full page contract" do
    headers = sign_in_with([ "billing:invoice:create" ])

    expect { get "/#{locale}/billing/invoices/new", headers: headers }
      .to within_budgets("billing/invoices/new")

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/new")
    expect(response).to be_within_props_budget("billing/invoices/new")
    expect(response).to have_resolvable_hrefs("billing/invoices/new")
    expect(response).to match_policy_capabilities("billing/invoices/new")
    page = PageMatchers.page_of(response)
    expect(page.dig("props", "meta", "formToken")).to be_present
    expect(page.dig("props", "data")).to eq(
      "createHref" => "/#{locale}/billing/invoices",
      "indexHref" => "/#{locale}/billing/invoices"
    )
  end

  it "denies the new page to viewers without the create permission and calls no upstream" do
    headers = sign_in_with([ "billing:invoice:read" ])

    get "/#{locale}/billing/invoices/new", headers: headers

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:any, /#{Regexp.escape(upstream_base_url)}/)).not_to have_been_made
  end

  it "creates an invoice through the idempotency claim and returns to the list" do
    headers = sign_in_with([ "billing:invoice:read", "billing:invoice:create" ])
    token = form_token(headers)
    stub_create

    post "/#{locale}/billing/invoices",
         params: { customerName: " Ada ", status: "open", total: "1250.00", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices")
    expect(flash[:notice]).to eq(I18n.t("billing.invoices.created", number: "INV-101"))
    expect(a_request(:post, "#{upstream_base_url}/invoices").with do |request|
      JSON.parse(request.body) == {
        "customer_name" => "Ada",
        "status" => "open",
        "total_minor" => 125_000
      }
    end).to have_been_made.once
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("create")
    expect(event.upstream_id).to eq("inv_101")
  end

  it "replays a create without a second upstream call" do
    headers = sign_in_with([ "billing:invoice:read", "billing:invoice:create" ])
    token = form_token(headers)
    stub_create
    params = { customerName: "Ada", status: "open", total: "1250.00", token: token }

    post "/#{locale}/billing/invoices", params: params, headers: headers
    expect(response).to have_http_status(:see_other)
    post "/#{locale}/billing/invoices", params: params, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(a_request(:post, "#{upstream_base_url}/invoices")).to have_been_made.once
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
  end

  it "redirects a bad form back to new with the field errors next to the fields" do
    headers = sign_in_with([ "billing:invoice:read", "billing:invoice:create" ])
    token = form_token(headers)

    post "/#{locale}/billing/invoices",
         params: { customerName: "", status: "draft", total: "abc", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices/new")
    expect(a_request(:post, "#{upstream_base_url}/invoices")).not_to have_been_made
    expect(Rafelo::Core::IdempotencyKey.count).to eq(0)

    follow_redirect(headers.fetch("Cookie"))

    expect(response).to have_http_status(:ok)
    expect(PageMatchers.page_of(response).dig("props", "errors")).to include(
      "customerName" => "can't be blank",
      "status" => "is not valid",
      "total" => "is not valid"
    )
  end

  it "returns an upstream field error next to the field" do
    headers = sign_in_with([ "billing:invoice:read", "billing:invoice:create" ])
    token = form_token(headers)
    stub_create(
      status: 422,
      body: { errors: { customer_name: [ "taken" ] } }.to_json
    )

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.00", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices/new")
    follow_redirect(headers.fetch("Cookie"))
    expect(PageMatchers.page_of(response).dig("props", "errors", "customerName"))
      .to eq("has already been taken")
    expect(Rafelo::Core::AuditEvent.where(event: "write", outcome: "failure").count).to eq(1)
  end

  it "redirects a conflict back to new with a base error" do
    headers = sign_in_with([ "billing:invoice:read", "billing:invoice:create" ])
    token = form_token(headers)
    stub_create(status: 409, body: "{}")

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.00", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    follow_redirect(headers.fetch("Cookie"))
    expect(PageMatchers.page_of(response).dig("props", "errors", "base"))
      .to eq(I18n.t("core.errors.fields.conflict"))
  end

  it "denies create to viewers without the create permission and calls no upstream" do
    headers = sign_in_with([ "billing:invoice:read" ])

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.00", token: "token" },
         headers: headers

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:any, /#{Regexp.escape(upstream_base_url)}/)).not_to have_been_made
  end
end
