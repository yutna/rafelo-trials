require "rails_helper"

RSpec.describe "Billing invoices", type: :request do
  let(:locale) { I18n.default_locale }
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:grants) { [ RafeloTrials::Billing::Permissions::INVOICE_READ ] }
  let(:delete_grants) { grants + [ RafeloTrials::Billing::Permissions::INVOICE_DELETE ] }
  let(:create_grants) { grants + [ RafeloTrials::Billing::Permissions::INVOICE_CREATE ] }
  let(:create_headers) { auth_headers(grants: create_grants) }

  def index_fixture
    JSON.parse(Rails.root.join("engines/billing/spec/fixtures/upstream/invoices/index.json").read)
  end

  def stub_invoices(fixture)
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: { page: "1", per_page: Rafelo::Core::ListQuery.max_per_page.to_s })
      .to_return(status: 200, body: fixture.to_json, headers: { "Content-Type" => "application/json" })
  end

  def stub_create_invoice
    stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(
        status: 201,
        body: Rails.root.join("engines/billing/spec/fixtures/upstream/invoices/create.json").read,
        headers: { "Content-Type" => "application/json" }
      )
  end

  def form_token
    get "/#{locale}/billing/invoices/new", headers: create_headers
    PageMatchers.page_of(response).dig("props", "meta", "formToken")
  end

  def index_form_token(headers)
    stub_invoices(index_fixture)
    get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}", headers: headers
    PageMatchers.page_of(response).dig("props", "meta", "formToken")
  end

  it "renders the index page contract at the maximum page size" do
    fixture = index_fixture
    stub_invoices(fixture)

    expect {
      get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}",
          headers: create_headers
    }.to within_budgets("billing/invoices/index")

    page = PageMatchers.page_of(response)
    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page.dig("props", "pagination", "total")).to eq(fixture.dig("pagination", "total"))
    expect(page.dig("props", "can", "invoice.delete", "allowed")).to be(false)
    expect(page.dig("props", "data", "items").first).to eq(
      "id" => "invoice-1",
      "number" => "INV-1000",
      "customerName" => "Ada",
      "customerEmail" => "ada@example.test",
      "status" => "draft",
      "total" => { "minor" => 125_000, "currency" => "THB", "exponent" => 2 },
      "issuedOn" => "2026-01-01",
      "deleteHref" => "/#{locale}/billing/invoices/invoice-1"
    )
  end

  it "offers the row delete control to a viewer with the delete grant" do
    stub_invoices(index_fixture)

    get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}",
        headers: auth_headers(grants: delete_grants)

    page = PageMatchers.page_of(response)
    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page.dig("props", "can", "invoice.delete", "allowed")).to be(true)
    expect(page.dig("props", "data", "items").first["deleteHref"]).to eq(
      "/#{locale}/billing/invoices/invoice-1"
    )
  end

  it "offers the new invoice link only to a viewer with the create grant" do
    stub_invoices(index_fixture)

    get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}",
        headers: create_headers
    page = PageMatchers.page_of(response)
    expect(page.dig("props", "can", "invoice.create", "allowed")).to be(true)
    expect(page.dig("props", "data", "newHref")).to eq("/#{locale}/billing/invoices/new")

    get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}",
        headers: auth_headers(grants: grants)
    page = PageMatchers.page_of(response)
    expect(page.dig("props", "can", "invoice.create", "allowed")).to be(false)
  end

  it "renders the new page with the form token and the full page contract" do
    expect { get "/#{locale}/billing/invoices/new", headers: create_headers }
      .to within_budgets("billing/invoices/new")

    page = PageMatchers.page_of(response)
    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/new")
    expect(response).to be_within_props_budget("billing/invoices/new")
    expect(response).to have_resolvable_hrefs("billing/invoices/new")
    expect(response).to match_policy_capabilities("billing/invoices/new")
    expect(page.dig("props", "meta", "formToken")).to be_present
  end

  it "creates an invoice through the idempotency claim and returns to the list" do
    token = form_token
    stub_create_invoice

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.00", token: token },
         headers: create_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices")
    expect(a_request(:post, "#{upstream_base_url}/invoices").with(
      body: hash_including("customer_name" => "Ada", "status" => "open", "total_minor" => 125_000)
    )).to have_been_made.once
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("create")
    expect(event.upstream_id).to eq("invoice-201")
  end

  it "redirects a bad form back to new with the field errors" do
    token = form_token

    post "/#{locale}/billing/invoices",
         params: { customerName: "", status: "draft", total: "abc", token: token },
         headers: create_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices/new")
    expect(a_request(:post, "#{upstream_base_url}/invoices")).not_to have_been_made

    follow_redirect(create_headers.fetch("Cookie"))
    expect(PageMatchers.page_of(response).dig("props", "errors")).to include(
      "customerName" => "can't be blank",
      "status" => "is not valid",
      "total" => "is not valid"
    )
  end

  it "returns an upstream field error next to the field" do
    token = form_token
    stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(
        status: 422,
        body: { errors: { customer_name: [ "taken" ] } }.to_json,
        headers: { "Content-Type" => "application/json" }
      )

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.00", token: token },
         headers: create_headers

    expect(response).to have_http_status(:see_other)
    follow_redirect(create_headers.fetch("Cookie"))
    expect(PageMatchers.page_of(response).dig("props", "errors", "customerName"))
      .to eq("has already been taken")
  end

  it "replays a create without a second upstream call" do
    token = form_token
    stub_create_invoice
    params = { customerName: "Ada", status: "open", total: "1250.00", token: token }

    post "/#{locale}/billing/invoices", params: params, headers: create_headers
    expect(response).to have_http_status(:see_other)
    post "/#{locale}/billing/invoices", params: params, headers: create_headers

    expect(response).to have_http_status(:see_other)
    expect(a_request(:post, "#{upstream_base_url}/invoices")).to have_been_made.once
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
  end

  it "forbids a viewer without the invoice grants and calls no upstream" do
    get "/#{locale}/billing/invoices/new",
        headers: auth_headers(grants: [ RafeloTrials::Billing::Permissions::WIDGETS_READ ])
    expect(response).to have_http_status(:forbidden)

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.00" },
         headers: auth_headers(grants: grants)
    expect(response).to have_http_status(:forbidden)

    expect(a_request(:any, "#{upstream_base_url}/invoices")).not_to have_been_made
  end

  it "forbids a viewer without the invoice read grant and calls no upstream" do
    get "/#{locale}/billing/invoices",
        headers: auth_headers(grants: [ RafeloTrials::Billing::Permissions::WIDGETS_READ ])

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:get, "#{upstream_base_url}/invoices")).not_to have_been_made
  end

  it "deletes through the gateway, redirects with 303, and replays without a second call" do
    headers = auth_headers(grants: delete_grants)
    token = index_form_token(headers)
    stub_request(:delete, "#{upstream_base_url}/invoices/invoice-1").to_return(status: 204)

    delete "/#{locale}/billing/invoices/invoice-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(flash[:notice]).to eq(I18n.t("billing.invoices.deleted"))
    expect(response).to redirect_to("/#{locale}/billing/invoices")

    delete "/#{locale}/billing/invoices/invoice-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(a_request(:delete, "#{upstream_base_url}/invoices/invoice-1")).to have_been_made.once
  end

  it "redirects back with a message when the upstream rejects the delete" do
    headers = auth_headers(grants: delete_grants)
    token = index_form_token(headers)
    stub_request(:delete, "#{upstream_base_url}/invoices/invoice-1")
      .to_return(status: 422, body: '{"errors":{"base":["locked"]}}',
                 headers: { "Content-Type" => "application/json" })

    delete "/#{locale}/billing/invoices/invoice-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response).to redirect_to("/#{locale}/billing/invoices")
    expect(a_request(:delete, "#{upstream_base_url}/invoices/invoice-1")).to have_been_made.once
  end

  it "redirects back with an error and calls no upstream when the token is refused" do
    headers = auth_headers(grants: delete_grants)

    delete "/#{locale}/billing/invoices/invoice-1", params: { token: "not-a-token" }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response).to redirect_to("/#{locale}/billing/invoices")
    expect(a_request(:delete, "#{upstream_base_url}/invoices/invoice-1")).not_to have_been_made
  end

  it "forbids a viewer without the invoice delete grant and calls no upstream" do
    delete "/#{locale}/billing/invoices/invoice-1",
           params: { token: "not-a-token" }, headers: auth_headers(grants: grants)

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:delete, "#{upstream_base_url}/invoices/invoice-1")).not_to have_been_made
  end

  it "answers 404 for a delete id with an encoded delimiter and calls no upstream" do
    headers = auth_headers(grants: delete_grants)
    token = index_form_token(headers)

    delete "/#{locale}/billing/invoices/1%2Fnotes", params: { token: token }, headers: headers

    expect(response).to have_http_status(:not_found)
    expect(a_request(:any, /%2F|%3F/i)).not_to have_been_made
  end
end
