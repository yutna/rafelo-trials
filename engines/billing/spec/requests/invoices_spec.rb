require "rails_helper"

RSpec.describe "billing/invoices", type: :request do
  let(:locale) { I18n.default_locale }
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:read_headers) { auth_headers(grants: [ RafeloTrials::Billing::Permissions::INVOICE_READ ]) }
  let(:create_headers) do
    auth_headers(
      grants: [
        RafeloTrials::Billing::Permissions::INVOICE_READ,
        RafeloTrials::Billing::Permissions::INVOICE_CREATE
      ]
    )
  end
  let(:delete_headers) do
    auth_headers(
      grants: [
        RafeloTrials::Billing::Permissions::INVOICE_READ,
        RafeloTrials::Billing::Permissions::INVOICE_DELETE
      ]
    )
  end

  def fixture_payload
    JSON.parse(Rails.root.join("engines/billing/spec/fixtures/upstream/invoices/index.json").read)
  end

  def stub_index(payload = fixture_payload)
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including({}))
      .to_return(status: 200, body: payload.to_json, headers: { "Content-Type" => "application/json" })
  end

  def stub_create_invoice
    stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(
        status: 201,
        body: Rails.root.join("engines/billing/spec/fixtures/upstream/invoices/create.json").read,
        headers: { "Content-Type" => "application/json" }
      )
  end

  def stub_delete_invoice(status: 200, body: nil)
    body ||= if status == 204
      ""
    else
      Rails.root.join("engines/billing/spec/fixtures/upstream/invoices/delete.json").read
    end
    stub_request(:delete, "#{upstream_base_url}/invoices/inv_1")
      .to_return(status: status, body: body, headers: { "Content-Type" => "application/json" })
  end

  def page_body
    PageMatchers.page_of(response)
  end

  def form_token
    get "/#{locale}/billing/invoices/new", headers: create_headers
    page_body.dig("props", "meta", "formToken")
  end

  def index_form_token(headers = delete_headers)
    stub_index
    get "/#{locale}/billing/invoices", headers: headers
    page_body.dig("props", "meta", "formToken")
  end

  it "renders the index page contract at the maximum page size" do
    payload = fixture_payload
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including("page" => "1", "per_page" => Rafelo::Core::ListQuery.max_per_page.to_s))
      .to_return(status: 200, body: payload.to_json, headers: { "Content-Type" => "application/json" })

    expect do
      get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}", headers: read_headers
    end.to within_budgets("billing/invoices/index")

    expect(response).to have_http_status(:ok)
    expect(page_body["component"]).to eq("billing/invoices/index")
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")

    props = page_body.fetch("props")
    expect(props.dig("pagination", "total")).to eq(payload.dig("pagination", "total"))
    expect(props.dig("data", "items", 0)).to include(
      "id" => "inv_1",
      "number" => "INV-1000",
      "customerName" => "Ada Lovelace",
      "customerEmail" => "customer.1@example.test",
      "status" => "draft",
      "issuedOn" => "2026-01-01",
      "deleteHref" => "/#{locale}/billing/invoices/inv_1"
    )
    expect(props.dig("data", "items", 0, "total")).to eq(
      "minor" => 125_000,
      "currency" => "THB",
      "exponent" => 2
    )
    expect(props.dig("data", "newHref")).to eq("/#{locale}/billing/invoices/new")
    expect(props.dig("meta", "formToken")).to be_present
    expect(props.dig("can", "invoice.create", "allowed")).to be(false)
    expect(props.dig("can", "invoice.delete", "allowed")).to be(false)
    current_nav = props.fetch("nav").select { |entry| entry["current"] }.map { |entry| entry["key"] }
    expect(current_nav).to eq([ "billing" ])
  end

  it "renders an empty invoice list" do
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including({}))
      .to_return(
        status: 200,
        body: {
          data: [],
          pagination: { kind: "offset", page: 1, perPage: 25, total: 0, pageCount: 0 }
        }.to_json,
        headers: { "Content-Type" => "application/json" }
      )

    get "/#{locale}/billing/invoices", headers: read_headers

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page_body.dig("props", "data", "items")).to eq([])
    expect(page_body.dig("props", "pagination", "total")).to eq(0)
  end

  it "offers the new invoice link only to a viewer with the invoice create grant" do
    stub_index

    get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}",
        headers: create_headers
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page_body.dig("props", "can", "invoice.create", "allowed")).to be(true)

    get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}",
        headers: read_headers
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page_body.dig("props", "can", "invoice.create", "allowed")).to be(false)
  end

  it "offers the delete capability only to a viewer with the invoice delete grant" do
    stub_index

    get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}",
        headers: delete_headers
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page_body.dig("props", "can", "invoice.delete", "allowed")).to be(true)

    get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}",
        headers: create_headers
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page_body.dig("props", "can", "invoice.delete", "allowed")).to be(false)
  end

  it "renders the new invoice page with the form token and the full page contract" do
    expect do
      get "/#{locale}/billing/invoices/new", headers: create_headers
    end.to within_budgets("billing/invoices/new")

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/new")
    expect(response).to be_within_props_budget("billing/invoices/new")
    expect(response).to have_resolvable_hrefs("billing/invoices/new")
    expect(response).to match_policy_capabilities("billing/invoices/new")
    expect(page_body.dig("props", "meta", "formToken")).to be_present
    expect(page_body.dig("props", "data")).to include(
      "createHref" => "/#{locale}/billing/invoices",
      "indexHref" => "/#{locale}/billing/invoices"
    )
  end

  it "creates an invoice through the idempotency claim and returns to the list" do
    token = form_token
    stub_create_invoice

    post "/#{locale}/billing/invoices",
         params: { customerName: " Ada ", status: "open", total: "1250.00", token: token },
         headers: create_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices")
    expect(flash[:notice]).to eq(I18n.t("billing.invoices.created", number: "INV-1201"))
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
    expect(Rafelo::Core::IdempotencyKey.count).to eq(0)

    follow_redirect(create_headers.fetch("Cookie"))
    expect(response).to have_http_status(:ok)
    expect(page_body.dig("props", "errors")).to include(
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
    expect(response.location).to end_with("/#{locale}/billing/invoices/new")
    follow_redirect(create_headers.fetch("Cookie"))
    expect(page_body.dig("props", "errors", "customerName")).to eq("has already been taken")
    expect(Rafelo::Core::AuditEvent.where(event: "write", outcome: "failure").count).to eq(1)
  end

  it "redirects a conflict back to new with a base error" do
    token = form_token
    stub_request(:post, "#{upstream_base_url}/invoices")
      .to_return(status: 409, body: "{}", headers: { "Content-Type" => "application/json" })

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.00", token: token },
         headers: create_headers

    expect(response).to have_http_status(:see_other)
    follow_redirect(create_headers.fetch("Cookie"))
    expect(page_body.dig("props", "errors", "base")).to eq(I18n.t("core.errors.fields.conflict"))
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

  it "deletes an invoice through the idempotency claim and returns to the list" do
    token = index_form_token
    stub_delete_invoice(status: 204)

    delete "/#{locale}/billing/invoices/inv_1", params: { token: token }, headers: delete_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices")
    expect(flash[:notice]).to eq(I18n.t("billing.invoices.deleted"))
    expect(a_request(:delete, "#{upstream_base_url}/invoices/inv_1")).to have_been_made.once
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("destroy")
    expect(event.upstream_id).to eq("inv_1")
  end

  it "replays a delete without a second upstream call" do
    token = index_form_token
    stub_delete_invoice

    delete "/#{locale}/billing/invoices/inv_1", params: { token: token }, headers: delete_headers
    expect(response).to have_http_status(:see_other)
    delete "/#{locale}/billing/invoices/inv_1", params: { token: token }, headers: delete_headers

    expect(response).to have_http_status(:see_other)
    expect(a_request(:delete, "#{upstream_base_url}/invoices/inv_1")).to have_been_made.once
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
  end

  it "refuses a delete without a valid form token and calls no upstream" do
    stub_index
    delete "/#{locale}/billing/invoices/inv_1", headers: delete_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices")
    expect(a_request(:delete, "#{upstream_base_url}/invoices/inv_1")).not_to have_been_made
    follow_redirect(delete_headers.fetch("Cookie"))
    expect(page_body.dig("props", "errors", "base"))
      .to eq(I18n.t("core.idempotency.invalid_token"))
  end

  it "redirects a delete conflict back to the list with a base error" do
    token = index_form_token
    stub_delete_invoice(status: 409, body: "{}")

    delete "/#{locale}/billing/invoices/inv_1", params: { token: token }, headers: delete_headers

    expect(response).to have_http_status(:see_other)
    expect(response.location).to end_with("/#{locale}/billing/invoices")
    follow_redirect(delete_headers.fetch("Cookie"))
    expect(page_body.dig("props", "errors", "base")).to eq(I18n.t("core.errors.fields.conflict"))
    expect(Rafelo::Core::AuditEvent.where(event: "write", outcome: "failure").count).to eq(1)
  end

  it "forbids a viewer without the invoice delete grant and calls no upstream" do
    [ read_headers, create_headers ].each do |headers|
      delete "/#{locale}/billing/invoices/inv_1", headers: headers

      expect(response).to have_http_status(:forbidden)
    end

    expect(a_request(:any, /#{Regexp.escape(upstream_base_url)}/)).not_to have_been_made
  end

  it "denies a viewer without the invoice read permission without calling the upstream" do
    [ [], [ "billing:invoice:create" ] ].each do |grants|
      get "/#{locale}/billing/invoices", headers: auth_headers(grants: grants)

      expect(response).to have_http_status(:forbidden)
      expect(page_body.dig("props", "nav").map { |entry| entry["key"] }).not_to include("billing")
    end

    expect(a_request(:any, /#{Regexp.escape(upstream_base_url)}/)).not_to have_been_made
  end

  it "forbids a viewer without the invoice create grant and calls no upstream" do
    get "/#{locale}/billing/invoices/new", headers: read_headers
    expect(response).to have_http_status(:forbidden)

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "1250.00" },
         headers: read_headers
    expect(response).to have_http_status(:forbidden)

    expect(a_request(:any, /#{Regexp.escape(upstream_base_url)}/)).not_to have_been_made
  end
end
