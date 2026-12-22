require_relative "../rails_helper"

RSpec.describe "billing/invoices", type: :request do
  let(:locale) { I18n.default_locale }
  let(:read_permission) { RafeloTrials::Billing::Permissions::INVOICE_READ }
  let(:create_permission) { RafeloTrials::Billing::Permissions::INVOICE_CREATE }
  let(:delete_permission) { RafeloTrials::Billing::Permissions::INVOICE_DELETE }
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }

  def index_fixture
    JSON.parse(
      Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json").read
    )
  end

  def create_fixture
    JSON.parse(
      Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/create.json").read
    )
  end

  def stub_invoices(payload = index_fixture)
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including({}))
      .to_return(
        status: 200,
        body: payload.to_json,
        headers: { "Content-Type" => "application/json" }
      )
  end

  def page_body
    PageMatchers.page_of(response)
  end

  def form_token(headers, path: "/en/billing/invoices/new")
    get path, headers: headers
    PageMatchers.page_of(response).dig("props", "meta", "formToken")
  end

  def create_params(token, **overrides)
    {
      customerName: "Ada",
      status: "open",
      total: "125000",
      token: token
    }.merge(overrides)
  end

  it "renders the index page contract at the maximum page size" do
    fixture = index_fixture
    items = fixture.fetch("items")
    total = fixture.dig("pagination", "total")
    headers = auth_headers(grants: [ read_permission ])
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: { page: "1", per_page: Rafelo::Core::ListQuery.max_per_page.to_s })
      .to_return(
        status: 200,
        body: { items: items, pagination: { total: total } }.to_json,
        headers: { "Content-Type" => "application/json" }
      )

    expect {
      get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}", headers: headers
    }.to within_budgets("billing/invoices/index")

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")

    page = page_body
    expect(page["component"]).to eq("billing/invoices/index")
    expect(page.dig("props", "data", "items").length).to eq(Rafelo::Core::ListQuery.max_per_page)
    expect(page.dig("props", "data", "items").first).to eq(
      "id" => "inv-1",
      "number" => "INV-1000",
      "customerName" => "Ada",
      "customerEmail" => "ada@example.com",
      "status" => "draft",
      "total" => { "minor" => 125_000, "currency" => "THB", "exponent" => 2 },
      "issuedOn" => "2026-01-01",
      "deleteHref" => "/#{locale}/billing/invoices/inv-1?per_page=#{Rafelo::Core::ListQuery.max_per_page}"
    )
    expect(
      page.dig("props", "data", "items").all? { |item| item.fetch("deleteHref").start_with?("/#{locale}/billing/invoices/") }
    ).to be(true)
    expect(page.dig("props", "meta", "formToken")).to be_present
    expect(page.dig("props", "can", "invoice.delete")).to eq(
      "allowed" => false, "reason" => "forbidden"
    )
    expect(page.dig("props", "data", "newHref")).to eq("/#{locale}/billing/invoices/new")
    expect(page.dig("props", "pagination", "total")).to eq(total)
    expect(page.dig("props", "nav").find { |entry| entry["key"] == "billing" }).to include(
      "label" => "Billing",
      "current" => true
    )
  end

  it "renders the page under the Thai locale at the maximum page size with the wire date still Gregorian" do
    stub_invoices
    headers = auth_headers(grants: [ read_permission ])

    expect {
      get "/th/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}", headers: headers
    }.to within_budgets("billing/invoices/index")

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    page = page_body
    expect(page["component"]).to eq("billing/invoices/index")
    expect(page.dig("props", "data", "items").length).to eq(Rafelo::Core::ListQuery.max_per_page)
    expect(page.dig("props", "data", "items").first.fetch("customerEmail")).to eq("ada@example.com")
    expect(page.dig("props", "data", "items").first.fetch("issuedOn")).to eq("2026-01-01")
    expect(page.dig("props", "data", "items").first.fetch("deleteHref")).to eq(
      "/th/billing/invoices/inv-1?per_page=#{Rafelo::Core::ListQuery.max_per_page}"
    )
  end

  it "offers the new invoice capability only when the create permission allows it" do
    stub_invoices
    read_only = auth_headers(grants: [ read_permission ])

    get "/en/billing/invoices", headers: read_only

    page = page_body
    expect(page.dig("props", "data", "newHref")).to eq("/en/billing/invoices/new")
    expect(page.dig("props", "can", "invoice.create")).to eq(
      "allowed" => false,
      "reason" => "forbidden"
    )
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")

    permitted = auth_headers(grants: [ read_permission, create_permission ])
    get "/en/billing/invoices", headers: permitted

    page = page_body
    expect(page.dig("props", "can", "invoice.create")).to eq(
      "allowed" => true,
      "reason" => nil
    )
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
  end

  it "offers the delete capability and row hrefs with the list query to a permitted viewer" do
    headers = auth_headers(grants: [ read_permission, delete_permission ])
    stub_invoices

    get "/en/billing/invoices?page=2&per_page=10", headers: headers

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    page = page_body
    expect(page.dig("props", "can", "invoice.delete")).to eq(
      "allowed" => true, "reason" => nil
    )
    uri = URI.parse(page.dig("props", "data", "items", 0, "deleteHref"))
    expect(uri.path).to eq("/en/billing/invoices/inv-1")
    expect(Rack::Utils.parse_query(uri.query)).to eq("page" => "2", "per_page" => "10")
  end

  it "renders the new invoice page contract with a form token and no upstream call" do
    headers = auth_headers(grants: [ read_permission, create_permission ])

    expect { get "/en/billing/invoices/new", headers: headers }
      .to within_budgets("billing/invoices/new")

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/new")
    expect(response).to be_within_props_budget("billing/invoices/new")
    expect(response).to have_resolvable_hrefs("billing/invoices/new")
    expect(response).to match_policy_capabilities("billing/invoices/new")

    page = PageMatchers.page_of(response)
    expect(page["component"]).to eq("billing/invoices/new")
    expect(page.dig("props", "meta", "formToken")).to be_present
    expect(page.dig("props", "data")).to eq(
      "createHref" => "/en/billing/invoices",
      "indexHref" => "/en/billing/invoices"
    )
    expect(a_request(:any, /localhost:4000/)).not_to have_been_made
  end

  it "creates an invoice, returns to the list with a notice, and replays without a second upstream call" do
    headers = auth_headers(grants: [ read_permission, create_permission ])
    token = form_token(headers)
    expected_body = {
      customer_name: "Ada",
      status: "open",
      total_minor: 125_000,
      currency: "THB"
    }
    stub_request(:post, "#{upstream_base_url}/invoices")
      .with do |request|
        JSON.parse(request.body, symbolize_names: true) == expected_body
      end
      .to_return(
        status: 201,
        body: create_fixture.to_json,
        headers: { "Content-Type" => "application/json" }
      )
    params = create_params(token)

    post "/en/billing/invoices", params: params, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/en/billing/invoices")
    expect(flash[:notice]).to eq(I18n.t("billing.invoices.created", number: "INV-1100", locale: :en))
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("create")
    expect(event.upstream_id).to eq("inv-101")

    post "/en/billing/invoices", params: params, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/en/billing/invoices")
    expect(a_request(:post, "#{upstream_base_url}/invoices")).to have_been_made.once
  end

  it "redirects a bad form back with translated field errors and calls no upstream" do
    headers = auth_headers(grants: [ create_permission ])
    token = form_token(headers)

    post "/en/billing/invoices",
         params: { customerName: "", status: "draft", total: "12.5", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/en/billing/invoices/new")
    expect(a_request(:any, /localhost:4000/)).not_to have_been_made

    follow_redirect(headers.fetch("Cookie"))
    errors = PageMatchers.page_of(response).dig("props", "errors")
    expect(errors).to eq(
      "customerName" => I18n.t("core.errors.fields.blank", locale: :en),
      "status" => I18n.t("core.errors.fields.invalid", locale: :en),
      "total" => I18n.t("core.errors.fields.invalid", locale: :en)
    )
  end

  it "shows the translated field errors in Thai" do
    headers = auth_headers(grants: [ create_permission ])
    token = form_token(headers, path: "/th/billing/invoices/new")

    post "/th/billing/invoices",
         params: { customerName: "", status: "unknown", total: "many", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    follow_redirect(headers.fetch("Cookie"))
    errors = PageMatchers.page_of(response).dig("props", "errors")
    expect(errors).to eq(
      "customerName" => I18n.t("core.errors.fields.blank", locale: :th),
      "status" => I18n.t("core.errors.fields.invalid", locale: :th),
      "total" => I18n.t("core.errors.fields.invalid", locale: :th)
    )
  end

  it "rejects an over-long customer name and a negative total without calling upstream" do
    headers = auth_headers(grants: [ create_permission ])
    token = form_token(headers)

    post "/en/billing/invoices",
         params: { customerName: "a" * 81, status: "paid", total: "-1", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/en/billing/invoices/new")
    expect(a_request(:any, /localhost:4000/)).not_to have_been_made

    follow_redirect(headers.fetch("Cookie"))
    errors = PageMatchers.page_of(response).dig("props", "errors")
    expect(errors["customerName"]).to eq(I18n.t("core.errors.fields.too_long", locale: :en))
    expect(errors["total"]).to eq(I18n.t("core.errors.fields.invalid", locale: :en))
  end

  it "accepts a zero total and an 80-character customer name" do
    headers = auth_headers(grants: [ create_permission ])
    token = form_token(headers)
    stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(
        status: 201,
        body: create_fixture.to_json,
        headers: { "Content-Type" => "application/json" }
      )

    post "/en/billing/invoices",
         params: create_params(token, customerName: "a" * 80, status: "cancelled", total: "0"),
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/en/billing/invoices")
  end

  it "maps upstream 422 errors to matching fields and the base error" do
    headers = auth_headers(grants: [ create_permission ])
    token = form_token(headers)
    stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(
        status: 422,
        body: { errors: { customer_name: [ "taken" ], mystery: [ "invalid" ] } }.to_json,
        headers: { "Content-Type" => "application/json" }
      )

    post "/en/billing/invoices", params: create_params(token), headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/en/billing/invoices/new")

    follow_redirect(headers.fetch("Cookie"))
    errors = PageMatchers.page_of(response).dig("props", "errors")
    expect(errors["customerName"]).to eq(I18n.t("core.errors.fields.taken", locale: :en))
    expect(errors["base"]).to eq(I18n.t("core.errors.fields.invalid", locale: :en))
  end

  it "redirects a conflict back to the form with a base error" do
    headers = auth_headers(grants: [ create_permission ])
    token = form_token(headers)
    stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(
        status: 409,
        body: "{}",
        headers: { "Content-Type" => "application/json" }
      )

    post "/en/billing/invoices", params: create_params(token), headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/en/billing/invoices/new")

    follow_redirect(headers.fetch("Cookie"))
    errors = PageMatchers.page_of(response).dig("props", "errors")
    expect(errors["base"]).to eq(I18n.t("core.errors.fields.conflict", locale: :en))
  end

  it "forbids a viewer without the invoice read permission and makes no upstream call" do
    [ [], [ delete_permission ] ].each do |grants|
      headers = auth_headers(grants: grants)

      [ "/en/billing/invoices", "/en/billing" ].each do |path|
        get path, headers: headers

        expect(response).to have_http_status(:forbidden)
        page = PageMatchers.page_of(response)
        expect(page.dig("props", "nav").map { |entry| entry["key"] }).not_to include("billing")
      end
    end

    expect(a_request(:any, /localhost:4000/)).not_to have_been_made
  end

  it "refuses new and create without the create permission and makes no upstream call" do
    headers = auth_headers(grants: [ read_permission ])

    get "/en/billing/invoices/new", headers: headers

    expect(response).to have_http_status(:forbidden)

    post "/en/billing/invoices", params: create_params("token"), headers: headers

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:any, /localhost:4000/)).not_to have_been_made
  end

  it "deletes an invoice once with the form token, keeps the list query, and replays the redirect" do
    headers = auth_headers(grants: [ read_permission, delete_permission ])
    stub_invoices
    token = form_token(headers, path: "/en/billing/invoices")
    expect(token).to be_present
    delete_stub = stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(status: 204, body: "")

    delete "/en/billing/invoices/inv-1?page=2&per_page=10",
           params: { token: token },
           headers: headers

    expect(response).to have_http_status(:see_other)
    location = URI.parse(response.location)
    expect(location.path).to eq("/en/billing/invoices")
    expect(Rack::Utils.parse_query(location.query)).to eq("page" => "2", "per_page" => "10")
    expect(delete_stub).to have_been_requested.once
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("destroy")
    expect(event.upstream_id).to eq("inv-1")

    follow_redirect(headers.fetch("Cookie"))
    expect(response).to have_http_status(:ok)
    expect(page_body.dig("flash", "notice")).to eq(I18n.t("billing.invoices.deleted"))

    delete "/en/billing/invoices/inv-1?page=2&per_page=10",
           params: { token: token },
           headers: headers

    expect(response).to have_http_status(:see_other)
    location = URI.parse(response.location)
    expect(location.path).to eq("/en/billing/invoices")
    expect(Rack::Utils.parse_query(location.query)).to eq("page" => "2", "per_page" => "10")
    expect(delete_stub).to have_been_requested.once
  end

  it "forbids a viewer without billing:invoice:delete and makes no upstream call" do
    headers = auth_headers(grants: [ read_permission ])

    delete "/en/billing/invoices/inv-1", params: { token: "token" }, headers: headers

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:delete, "#{upstream_base_url}/invoices/inv-1")).not_to have_been_made
    expect(Rafelo::Core::IdempotencyKey.count).to eq(0)
  end

  it "redirects back with a base error when the token is blank or invalid and calls no upstream" do
    headers = auth_headers(grants: [ read_permission, delete_permission ])
    stub_invoices

    [ nil, "", "not-a-token" ].each do |token|
      params = token.nil? ? {} : { token: token }
      delete "/en/billing/invoices/inv-1", params: params, headers: headers

      expect(response).to have_http_status(:see_other)
      expect(URI(response.location).path).to eq("/en/billing/invoices")
      follow_redirect(headers.fetch("Cookie"))
      expect(page_body.dig("props", "errors", "base"))
        .to eq(I18n.t("core.idempotency.invalid_token"))
    end

    expect(a_request(:delete, "#{upstream_base_url}/invoices/inv-1")).not_to have_been_made
  end

  it "redirects back with a base error when the upstream rejects the delete" do
    headers = auth_headers(grants: [ read_permission, delete_permission ])
    stub_invoices
    token = form_token(headers, path: "/en/billing/invoices")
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
    expect(page_body.dig("props", "errors", "base"))
      .to eq(I18n.t("core.errors.fields.invalid"))
  end

  it "redirects back with a base error when the upstream conflicts" do
    headers = auth_headers(grants: [ read_permission, delete_permission ])
    stub_invoices
    token = form_token(headers, path: "/en/billing/invoices")
    stub_request(:delete, "#{upstream_base_url}/invoices/inv-1")
      .to_return(status: 409, body: "{}", headers: { "Content-Type" => "application/json" })

    delete "/en/billing/invoices/inv-1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to eq("/en/billing/invoices")
    follow_redirect(headers.fetch("Cookie"))
    expect(page_body.dig("props", "errors", "base"))
      .to eq(I18n.t("core.errors.fields.conflict"))
  end
end
