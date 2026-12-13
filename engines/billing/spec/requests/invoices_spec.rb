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
    PageMatchers.page_of(response)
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
    fixture
  end

  def form_token(headers)
    get "/#{locale}/billing/invoices/new", headers: headers
    PageMatchers.page_of(response).dig("props", "meta", "formToken")
  end

  def stub_invoice_create(fixture: "create.json", status: 201)
    body = Rails.root.join("engines/billing/spec/fixtures/upstream/invoices", fixture).read
    stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(status: status, body: body, headers: { "Content-Type" => "application/json" })
  end

  it "renders the index page contract at the maximum page size" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ,
                             RafeloTrials::Billing::Permissions::INVOICE_CREATE,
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

    page = page_body
    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page.dig("props", "pagination", "total")).to eq(total)
    expect(page.dig("props", "meta", "formToken")).to be_present
    expect(page.dig("props", "can", "invoice.create")).to eq({ "allowed" => true, "reason" => nil })
    expect(page.dig("props", "can", "invoice.delete")).to eq({ "allowed" => true, "reason" => nil })
    expect(page.dig("props", "data", "newHref")).to end_with("/#{locale}/billing/invoices/new")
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

  it "marks the billing module current on the invoices page" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ ])
    stub_index

    get "/#{locale}/billing/invoices", headers: headers

    current = page_body.dig("props", "nav").select { |entry| entry["current"] }
    expect(current.map { |entry| entry["key"] }).to eq([ "billing" ])
  end

  it "offers no create or delete capability to a read-only viewer yet keeps the row hrefs" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ ])
    stub_index

    get "/#{locale}/billing/invoices", headers: headers

    expect(response).to have_http_status(:ok)
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page_body.dig("props", "can", "invoice.create"))
      .to eq("allowed" => false, "reason" => "forbidden")
    expect(page_body.dig("props", "can", "invoice.delete"))
      .to eq("allowed" => false, "reason" => "forbidden")
    expect(page_body.dig("props", "data", "items").first["deleteHref"])
      .to eq("/#{locale}/billing/invoices/invoice-1")
  end

  it "forbids a viewer without the invoice read grant and calls no upstream" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_CREATE ])

    get "/#{locale}/billing/invoices", headers: headers

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:get, "#{upstream_base_url}/invoices")).not_to have_been_made
  end

  it "refuses the new page and the create action without the create permission and calls no upstream" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ,
                             RafeloTrials::Billing::Permissions::INVOICE_DELETE ])

    get "/#{locale}/billing/invoices/new", headers: headers
    expect(response).to have_http_status(:forbidden)

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "12.50", token: "unused" },
         headers: headers
    expect(response).to have_http_status(:forbidden)
    expect(a_request(:post, "#{upstream_base_url}/invoices")).not_to have_been_made
  end

  it "renders the new page contract with the form token" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ,
                             RafeloTrials::Billing::Permissions::INVOICE_CREATE ])

    expect { get "/#{locale}/billing/invoices/new", headers: headers }
      .to within_budgets("billing/invoices/new")

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/new")
    expect(response).to be_within_props_budget("billing/invoices/new")
    expect(response).to have_resolvable_hrefs("billing/invoices/new")
    expect(response).to match_policy_capabilities("billing/invoices/new")
    expect(page_body.dig("props", "meta", "formToken")).to be_present
  end

  it "creates an invoice through the gateway, redirects 303, and replays without a second call" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ,
                             RafeloTrials::Billing::Permissions::INVOICE_CREATE ])
    token = form_token(headers)
    stub_invoice_create
    expected_payload = {
      customer_name: "Ada",
      status: "open",
      total_minor: 129_900,
      currency: "THB"
    }

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1299.00", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices")
    expect(flash[:notice]).to eq(I18n.t("billing.invoices.created", number: "INV-1101"))
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    expect(
      a_request(:post, "#{upstream_base_url}/invoices").with do |request|
        JSON.parse(request.body) == expected_payload.stringify_keys
      end
    ).to have_been_made.once

    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("create")
    expect(event.upstream_id).to eq("invoice-101")

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1299.00", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices")
    expect(a_request(:post, "#{upstream_base_url}/invoices")).to have_been_made.once
  end

  it "redirects back with translated errors beside the fields when the form is invalid" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ,
                             RafeloTrials::Billing::Permissions::INVOICE_CREATE ])
    token = form_token(headers)

    post "/#{locale}/billing/invoices",
         params: { customerName: " ", status: "draft", total: "12.345", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices/new")
    expect(a_request(:post, "#{upstream_base_url}/invoices")).not_to have_been_made

    follow_redirect(headers.fetch("Cookie"))
    errors = page_body.dig("props", "errors")
    expect(errors).to include(
      "customerName" => I18n.t("core.errors.fields.blank"),
      "status" => I18n.t("core.errors.fields.invalid"),
      "total" => I18n.t("core.errors.fields.invalid")
    )
  end

  it "redirects back with a fresh token when the same token carries an edited payload" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ,
                             RafeloTrials::Billing::Permissions::INVOICE_CREATE ])
    token = form_token(headers)
    stub_invoice_create

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1299.00", token: token },
         headers: headers
    expect(response).to have_http_status(:see_other)

    post "/#{locale}/billing/invoices",
         params: { customerName: "Grace", status: "paid", total: "10.00", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices/new")
    expect(a_request(:post, "#{upstream_base_url}/invoices")).to have_been_made.once
    follow_redirect(headers.fetch("Cookie"))
    expect(page_body.dig("props", "errors", "base"))
      .to eq(I18n.t("core.idempotency.invalid_token"))
  end

  it "redirects back with mapped field errors and a base error when the upstream rejects the create" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ,
                             RafeloTrials::Billing::Permissions::INVOICE_CREATE ])
    token = form_token(headers)
    stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(
        status: 422,
        body: { errors: { customer_name: [ "blank" ], mystery: [ "wat" ] } }.to_json,
        headers: { "Content-Type" => "application/json" }
      )

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "12.50", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices/new")

    follow_redirect(headers.fetch("Cookie"))
    errors = page_body.dig("props", "errors")
    expect(errors).to include(
      "customerName" => I18n.t("core.errors.fields.blank"),
      "base" => I18n.t("core.errors.fields.invalid")
    )
  end

  it "redirects back with a conflict message when the upstream answers 409" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ,
                             RafeloTrials::Billing::Permissions::INVOICE_CREATE ])
    token = form_token(headers)
    stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(status: 409, body: "{}", headers: { "Content-Type" => "application/json" })

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "12.50", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices/new")

    follow_redirect(headers.fetch("Cookie"))
    expect(page_body.dig("props", "errors", "base"))
      .to eq(I18n.t("core.errors.fields.conflict"))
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
end
