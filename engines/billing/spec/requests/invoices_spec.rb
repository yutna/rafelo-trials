require "rails_helper"

RSpec.describe "billing/invoices", type: :request do
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:grants) { [ "billing:invoice:read", "billing:invoice:delete" ] }
  let(:headers) { auth_headers(grants: grants) }
  let(:create_headers) { auth_headers(grants: [ "billing:invoice:read", "billing:invoice:create" ]) }
  let(:fixture_path) do
    Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json")
  end
  let(:fixture) { JSON.parse(fixture_path.read) }
  let(:create_fixture) do
    Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/create.json").read
  end

  def stub_invoices(body: fixture, query: hash_including("page" => "1"))
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: query)
      .to_return(status: 200, body: body.to_json, headers: { "Content-Type" => "application/json" })
  end

  def form_token(request_headers, path = "/en/billing/invoices/new")
    get path, headers: request_headers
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
    expect(props.dig("meta", "formToken")).to be_present
    expect(props.dig("can", "invoice.delete", "allowed")).to be(true)
    expect(props.dig("data", "newInvoiceHref")).to eq("/en/billing/invoices/new")
    expect(props.dig("can", "invoice.create")).to eq("allowed" => false, "reason" => "forbidden")
    expect(props.dig("data", "items", 0)).to eq(
      "id" => "inv-1",
      "number" => "INV-1000",
      "customerName" => "Ada",
      "customerEmail" => "customer.1@example.test",
      "status" => "draft",
      "total" => { "minor" => 10_000, "currency" => "THB", "exponent" => 2 },
      "issuedOn" => "2026-01-01",
      "deleteHref" => "/en/billing/invoices/inv-1"
    )
  end

  it "offers the new-invoice link to a viewer who may create invoices" do
    stub_invoices

    get "/en/billing/invoices", headers: create_headers

    expect(response).to have_http_status(:ok)
    props = PageMatchers.page_of(response).fetch("props")
    expect(props.dig("can", "invoice.create")).to eq("allowed" => true, "reason" => nil)
    expect(props.dig("data", "newInvoiceHref")).to eq("/en/billing/invoices/new")
  end

  it "renders the invoice list in Thai with a Gregorian wire date" do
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
      "customerEmail" => "customer.1@example.test",
      "issuedOn" => "2026-01-01"
    )
  end

  it "renders the empty list" do
    stub_invoices(body: { "items" => [], "pagination" => { "total" => 0 } })

    get "/en/billing/invoices", headers: headers

    expect(response).to have_http_status(:ok)
    expect(PageMatchers.page_of(response).dig("props", "data", "items")).to eq([])
  end

  it "forbids a viewer without billing:invoice:read and calls no upstream" do
    forbidden = auth_headers(grants: [ "billing:invoice:create" ])

    get "/en/billing/invoices", headers: forbidden

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:get, "#{upstream_base_url}/invoices")).not_to have_been_made
  end

  it "offers delete only to a viewer with billing:invoice:delete" do
    read_only = auth_headers(grants: [ "billing:invoice:read" ])
    stub_invoices

    get "/en/billing/invoices", headers: read_only

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(PageMatchers.page_of(response).dig("props", "can", "invoice.delete", "allowed"))
      .to be(false)
  end

  it "deletes an invoice once with the idempotency claim and replays the redirect" do
    stub_invoices
    get "/en/billing/invoices", headers: headers
    token = PageMatchers.page_of(response).dig("props", "meta", "formToken")
    expect(token).to be_present
    stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(status: 204, body: "")

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/en/billing/invoices")
    expect(a_request(:delete, "#{upstream_base_url}/invoices/inv-1")).to have_been_made.once
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("destroy")
    expect(event.upstream_id).to eq("inv-1")

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/en/billing/invoices")
    expect(a_request(:delete, "#{upstream_base_url}/invoices/inv-1")).to have_been_made.once
  end

  it "forbids a viewer without billing:invoice:delete and calls no upstream" do
    read_only = auth_headers(grants: [ "billing:invoice:read" ])

    delete "/en/billing/invoices/inv-1", params: { token: "token" }, headers: read_only

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:delete, "#{upstream_base_url}/invoices/inv-1")).not_to have_been_made
    expect(Rafelo::Core::IdempotencyKey.count).to eq(0)
  end

  it "redirects back with a base error when the token is invalid and calls no upstream" do
    stub_invoices

    delete "/en/billing/invoices/inv-1", params: { token: "not-a-token" }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/en/billing/invoices")
    expect(a_request(:delete, "#{upstream_base_url}/invoices/inv-1")).not_to have_been_made
    follow_redirect(headers.fetch("Cookie"))
    expect(PageMatchers.page_of(response).dig("props", "errors", "base"))
      .to eq(I18n.t("core.idempotency.invalid_token"))
  end

  it "redirects back with a base error when the upstream rejects the delete" do
    stub_invoices
    get "/en/billing/invoices", headers: headers
    token = PageMatchers.page_of(response).dig("props", "meta", "formToken")
    stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(status: 422, body: { errors: { number: "taken" } }.to_json,
                 headers: { "Content-Type" => "application/json" })

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    follow_redirect(headers.fetch("Cookie"))
    expect(PageMatchers.page_of(response).dig("props", "errors", "base"))
      .to eq(I18n.t("core.errors.fields.invalid"))
  end

  it "redirects back with a base error when the upstream conflicts" do
    stub_invoices
    get "/en/billing/invoices", headers: headers
    token = PageMatchers.page_of(response).dig("props", "meta", "formToken")
    stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(status: 409, body: "{}", headers: { "Content-Type" => "application/json" })

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    follow_redirect(headers.fetch("Cookie"))
    expect(PageMatchers.page_of(response).dig("props", "errors", "base"))
      .to eq(I18n.t("core.errors.fields.conflict"))
  end

  it "renders the new invoice page contract" do
    expect { get "/en/billing/invoices/new", headers: create_headers }
      .to within_budgets("billing/invoices/new")

    expect(response).to have_http_status(:ok)
    expect(PageMatchers.page_of(response).fetch("component")).to eq("billing/invoices/new")
    expect(response).to match_page_schema("billing/invoices/new")
    expect(response).to be_within_props_budget("billing/invoices/new")
    expect(response).to have_resolvable_hrefs("billing/invoices/new")
    expect(response).to match_policy_capabilities("billing/invoices/new")

    props = PageMatchers.page_of(response).fetch("props")
    expect(props.dig("data", "createHref")).to eq("/en/billing/invoices")
    expect(props.dig("data", "indexHref")).to eq("/en/billing/invoices")
    expect(props.dig("data", "currency")).to eq("THB")
    expect(props.dig("data", "exponent")).to eq(2)
    expect(props.dig("meta", "formToken")).to be_present
  end

  it "forbids new and create without billing:invoice:create and calls no upstream" do
    read_only = auth_headers(grants: [ "billing:invoice:read" ])

    get "/en/billing/invoices/new", headers: read_only
    expect(response).to have_http_status(:forbidden)

    post "/en/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "120.50", token: "bad-token" },
         headers: read_only
    expect(response).to have_http_status(:forbidden)

    expect(a_request(:any, "#{upstream_base_url}/invoices")).not_to have_been_made
  end

  it "creates through the gateway, redirects to the list with 303, and replays without a second call" do
    token = form_token(create_headers)
    stub_request(:post, "#{upstream_base_url}/invoices")
      .with(body: { customer_name: "Ada", status: "open", total_minor: 12_050, currency: "THB" }.to_json)
      .to_return(status: 201, body: create_fixture, headers: { "Content-Type" => "application/json" })

    post "/en/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "120.50", token: token },
         headers: create_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/en/billing/invoices")
    expect(flash[:notice]).to eq("Invoice INV-1125 created.")
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("create")
    expect(event.upstream_id).to eq("inv-126")

    post "/en/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "120.50", token: token },
         headers: create_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/en/billing/invoices")
    expect(a_request(:post, "#{upstream_base_url}/invoices")).to have_been_made.once
  end

  it "redirects back with translated errors when create params are invalid" do
    post "/en/billing/invoices",
         params: { customerName: "", status: "draft", total: "abc", token: "bad-token" },
         headers: create_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/en/billing/invoices/new")

    follow_redirect(create_headers.fetch("Cookie"))
    errors = PageMatchers.page_of(response).dig("props", "errors")
    expect(errors).to include(
      "customerName" => "can't be blank",
      "status" => "is not valid",
      "total" => "is not valid"
    )
  end

  it "redirects back with Thai errors when create params are invalid under th" do
    post "/th/billing/invoices",
         params: { customerName: "", status: "open", total: "120.50", token: "bad-token" },
         headers: create_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/th/billing/invoices/new")

    follow_redirect(create_headers.fetch("Cookie"))
    expect(PageMatchers.page_of(response).dig("props", "errors", "customerName")).to eq("ห้ามเว้นว่าง")
  end

  it "redirects back with translated errors when the upstream rejects the create" do
    token = form_token(create_headers)
    stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(
        status: 422,
        body: { errors: { customer_name: [ "too_long" ], mystery: [ "taken" ] } }.to_json,
        headers: { "Content-Type" => "application/json" }
      )

    post "/en/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "120.50", token: token },
         headers: create_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/en/billing/invoices/new")

    follow_redirect(create_headers.fetch("Cookie"))
    errors = PageMatchers.page_of(response).dig("props", "errors")
    expect(errors["customerName"]).to eq("is too long")
    expect(errors["base"]).to eq("has already been taken")
    expect(Rafelo::Core::AuditEvent.where(event: "write", outcome: "failure").last).to be_present
  end

  it "redirects back with a conflict message when the upstream answers 409" do
    token = form_token(create_headers)
    stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(status: 409, body: "{}", headers: { "Content-Type" => "application/json" })

    post "/en/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "120.50", token: token },
         headers: create_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/en/billing/invoices/new")

    follow_redirect(create_headers.fetch("Cookie"))
    expect(PageMatchers.page_of(response).dig("props", "errors", "base"))
      .to eq("The invoice changed since you opened it.")
  end
end
