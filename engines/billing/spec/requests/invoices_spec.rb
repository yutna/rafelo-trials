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

  def create_fixture
    Rails.root.join("engines/billing/spec/fixtures/upstream/invoices/create.json").read
  end

  def page_body
    PageMatchers.page_of(response)
  end

  def form_token(headers)
    get "/#{locale}/billing/invoices/new", headers: headers
    page_body.dig("props", "meta", "formToken")
  end

  def stub_index
    fixture = index_fixture
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including({}))
      .to_return(status: 200, body: { items: fixture.fetch("items"), pagination: fixture.fetch("pagination") }.to_json,
                 headers: { "Content-Type" => "application/json" })
  end

  def stub_create(status: 201, body: nil)
    stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(status: status, body: body || create_fixture,
                 headers: { "Content-Type" => "application/json" })
  end

  it "renders the index page contract at the maximum page size" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ,
                             RafeloTrials::Billing::Permissions::INVOICE_CREATE,
                             RafeloTrials::Billing::Permissions::INVOICE_DELETE ])
    fixture = index_fixture
    items = fixture.fetch("items")
    total = fixture.dig("pagination", "total")
    stub_index

    expect { get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}", headers: headers }
      .to within_budgets("billing/invoices/index")

    page = page_body
    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page.dig("props", "pagination", "total")).to eq(total)
    expect(page.dig("props", "data", "newHref")).to end_with("/#{locale}/billing/invoices/new")
    expect(page.dig("props", "meta", "formToken")).to be_present
    expect(page.dig("props", "can", "invoice.create")).to eq({ "allowed" => true, "reason" => nil })
    expect(page.dig("props", "can", "invoice.delete")).to eq({ "allowed" => true, "reason" => nil })
    expect(page.dig("props", "data", "items").first).to include(
      "number" => "INV-1000",
      "customerName" => "Ada",
      "customerEmail" => "ada@example.test",
      "status" => "draft",
      "issuedOn" => "2026-01-01",
      "deleteHref" => "/#{locale}/billing/invoices/inv_1",
      "total" => { "minor" => 125_000, "currency" => "THB", "exponent" => 2 }
    )
  end

  it "offers the new-invoice link only to a viewer with the create grant" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ ])
    stub_index

    get "/#{locale}/billing/invoices", headers: headers

    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page_body.dig("props", "can", "invoice.create"))
      .to eq({ "allowed" => false, "reason" => "forbidden" })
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
      .to eq("/#{locale}/billing/invoices/inv_1")
  end

  it "renders the new page contract with a form token" do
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

  it "creates an invoice, returns to the list, and replays without a second call" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ,
                             RafeloTrials::Billing::Permissions::INVOICE_CREATE ])
    token = form_token(headers)
    stub_create

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", totalMinor: 125_000, token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices")
    expect(flash[:notice]).to eq("Invoice INV-1101 created.")
    expect(
      a_request(:post, "#{upstream_base_url}/invoices").with do |request|
        JSON.parse(request.body) == {
          "customer_name" => "Ada", "status" => "open",
          "total_minor" => 125_000, "currency" => "THB"
        }
      end
    ).to have_been_made.once
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("create")
    expect(event.upstream_id).to eq("inv_101")

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", totalMinor: 125_000, token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices")
    expect(a_request(:post, "#{upstream_base_url}/invoices")).to have_been_made.once
  end

  it "redirects a bad form back with the errors next to the fields and calls no upstream" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ,
                             RafeloTrials::Billing::Permissions::INVOICE_CREATE ])

    post "/#{locale}/billing/invoices",
         params: { customerName: "", status: "open", totalMinor: 0, token: "bad-token" },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response).to redirect_to("/#{locale}/billing/invoices/new")
    follow_redirect(headers.fetch("Cookie"))
    expect(page_body.dig("props", "errors", "customerName")).to eq("can't be blank")
    expect(page_body.dig("props", "errors", "totalMinor")).to be_present
    expect(a_request(:post, "#{upstream_base_url}/invoices")).not_to have_been_made
  end

  it "redirects back with the upstream's field error" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ,
                             RafeloTrials::Billing::Permissions::INVOICE_CREATE ])
    token = form_token(headers)
    stub_create(status: 422, body: { errors: { customer_name: [ "taken" ] } }.to_json)

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "paid", totalMinor: 125_000, token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response).to redirect_to("/#{locale}/billing/invoices/new")
    follow_redirect(headers.fetch("Cookie"))
    expect(page_body.dig("props", "errors", "customerName")).to eq("has already been taken")
  end

  it "redirects back with a base error when the upstream answers 409" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ,
                             RafeloTrials::Billing::Permissions::INVOICE_CREATE ])
    token = form_token(headers)
    stub_create(status: 409, body: { error: { code: "resource.conflict" } }.to_json)

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", totalMinor: 125_000, token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response).to redirect_to("/#{locale}/billing/invoices/new")
    follow_redirect(headers.fetch("Cookie"))
    expect(page_body.dig("props", "errors", "base")).to eq("The record changed since you opened it.")
  end

  it "forbids a viewer without the invoice create grant and calls no upstream" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ ])

    get "/#{locale}/billing/invoices/new", headers: headers
    expect(response).to have_http_status(:forbidden)

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", totalMinor: 125_000, token: "token" },
         headers: headers
    expect(response).to have_http_status(:forbidden)
    expect(a_request(:post, "#{upstream_base_url}/invoices")).not_to have_been_made
  end

  it "deletes an invoice with the idempotency claim, audits it, and replays without a second call" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ,
                             RafeloTrials::Billing::Permissions::INVOICE_DELETE ])
    stub_index
    get "/#{locale}/billing/invoices", headers: headers
    token = page_body.dig("props", "meta", "formToken")
    stub_request(:delete, "#{upstream_base_url}/invoices/inv_1")
      .to_return(status: 204, body: "")

    delete "/#{locale}/billing/invoices/inv_1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices")
    expect(a_request(:delete, "#{upstream_base_url}/invoices/inv_1")).to have_been_made.once
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("destroy")

    follow_redirect(headers.fetch("Cookie"))

    expect(page_body.dig("flash", "notice")).to eq("Invoice deleted.")
    expect(page_body.dig("props")).not_to have_key("flash")

    delete "/#{locale}/billing/invoices/inv_1", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(a_request(:delete, "#{upstream_base_url}/invoices/inv_1")).to have_been_made.once
  end

  it "forbids a delete without the invoice delete grant and calls no upstream" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_READ ])

    delete "/#{locale}/billing/invoices/inv_1", headers: headers

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:delete, "#{upstream_base_url}/invoices/inv_1")).not_to have_been_made
  end

  it "forbids a viewer without the invoice read grant and calls no upstream" do
    headers = sign_in_with([ RafeloTrials::Billing::Permissions::INVOICE_CREATE ])

    get "/#{locale}/billing/invoices", headers: headers

    expect(response).to have_http_status(:forbidden)
    expect(a_request(:get, "#{upstream_base_url}/invoices")).not_to have_been_made
  end
end
