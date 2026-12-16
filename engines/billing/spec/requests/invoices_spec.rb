require_relative "../rails_helper"

RSpec.describe "billing/invoices", type: :request do
  let(:locale) { I18n.default_locale }
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }
  let(:grants) { %w[billing:invoice:read billing:invoice:create] }
  let(:headers) { auth_headers(grants: grants) }

  def fixture_path(name)
    Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices", name)
  end

  def stub_upstream(method, path, fixture, status: 200)
    stub_request(method, "#{upstream_base_url}#{path}")
      .with(query: hash_including({}))
      .to_return(
        status: status,
        body: fixture_path(fixture).read,
        headers: { "Content-Type" => "application/json" }
      )
  end

  def page_props
    PageMatchers.page_of(response).fetch("props")
  end

  def form_token(path = "/#{locale}/billing/invoices/new")
    get path, headers: headers
    page_props.dig("meta", "formToken")
  end

  it "renders the index page contract at the maximum page size" do
    fixture = JSON.parse(fixture_path("index.json").read)
    items = fixture.fetch("items")
    total = fixture.dig("pagination", "total")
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
    expect(PageMatchers.page_of(response)["component"]).to eq("billing/invoices/index")
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page_props.dig("pagination", "total")).to eq(total)
    expect(page_props.dig("data", "items").length).to eq(Rafelo::Core::ListQuery.max_per_page)
    expect(page_props.dig("data", "newHref")).to eq("/#{locale}/billing/invoices/new")
    expect(page_props.dig("can", "invoice.create", "allowed")).to be(true)
  end

  it "does not offer create to a viewer without the create permission" do
    stub_upstream(:get, "/invoices", "index.json")
    read_only = auth_headers(grants: [ "billing:invoice:read" ])

    get "/#{locale}/billing/invoices", headers: read_only

    expect(response).to have_http_status(:ok)
    expect(page_props.dig("can", "invoice.create", "allowed")).to be(false)
    expect(page_props.dig("data", "newHref")).to eq("/#{locale}/billing/invoices/new")
  end

  it "renders the new page contract with the form token" do
    expect { get "/#{locale}/billing/invoices/new", headers: headers }
      .to within_budgets("billing/invoices/new")
    expect(response).to have_http_status(:ok)
    expect(PageMatchers.page_of(response)["component"]).to eq("billing/invoices/new")
    expect(response).to match_page_schema("billing/invoices/new")
    expect(response).to be_within_props_budget("billing/invoices/new")
    expect(response).to have_resolvable_hrefs("billing/invoices/new")
    expect(response).to match_policy_capabilities("billing/invoices/new")
    expect(page_props.dig("meta", "formToken")).to be_present
  end

  it "refuses the new page and create without the create permission and calls no upstream" do
    read_only = auth_headers(grants: [ "billing:invoice:read" ])

    get "/#{locale}/billing/invoices/new", headers: read_only
    expect(response).to have_http_status(:forbidden)

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "10.00", token: "any" },
         headers: read_only
    expect(response).to have_http_status(:forbidden)
    expect(a_request(:post, "#{upstream_base_url}/invoices")).not_to have_been_made
  end

  it "creates through the gateway, redirects to the list with 303, and replays without a second call" do
    token = form_token
    stub_upstream(:post, "/invoices", "create.json", status: 201)
    params = { customerName: "Ada", status: "open", total: "1000.00", token: token }

    post "/#{locale}/billing/invoices", params: params, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response).to redirect_to("/#{locale}/billing/invoices")
    expect(flash[:notice]).to eq(I18n.t("billing.invoices.created", number: "INV-1101"))
    expect(
      a_request(:post, "#{upstream_base_url}/invoices").with do |request|
        body = JSON.parse(request.body)
        body["customer_name"] == "Ada" && body["status"] == "open" &&
          body["total_minor"] == 100_000 && body["currency"] == "THB"
      end
    ).to have_been_made.once
    expect(Rafelo::Core::IdempotencyKey.count).to eq(1)
    event = Rafelo::Core::AuditEvent.where(event: "write", outcome: "success").last
    expect(event.resource).to eq("rafelo_trials/billing/invoices")
    expect(event.action).to eq("create")
    expect(event.upstream_id).to eq("invoice-101")

    post "/#{locale}/billing/invoices", params: params, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response).to redirect_to("/#{locale}/billing/invoices")
    expect(a_request(:post, "#{upstream_base_url}/invoices")).to have_been_made.once
  end

  it "redirects back with the field errors next to the fields when create params are invalid" do
    token = form_token

    post "/#{locale}/billing/invoices",
         params: { customerName: "", status: "bogus", total: "abc", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response).to redirect_to("/#{locale}/billing/invoices/new")
    follow_redirect(headers.fetch("Cookie"))
    errors = page_props.fetch("errors")
    expect(errors["customerName"]).to eq(I18n.t("core.errors.fields.blank"))
    expect(errors["status"]).to eq(I18n.t("core.errors.fields.invalid"))
    expect(errors["total"]).to eq(I18n.t("core.errors.fields.invalid"))
    expect(a_request(:post, "#{upstream_base_url}/invoices")).not_to have_been_made
  end

  it "redirects back with translated field errors in Thai" do
    token = form_token("/th/billing/invoices/new")

    post "/th/billing/invoices",
         params: { customerName: "", status: "bogus", total: "abc", token: token },
         headers: headers

    follow_redirect(headers.fetch("Cookie"))
    errors = page_props.fetch("errors")
    expect(errors["customerName"]).to eq(I18n.t("core.errors.fields.blank", locale: :th))
    expect(errors["status"]).to eq(I18n.t("core.errors.fields.invalid", locale: :th))
    expect(errors["total"]).to eq(I18n.t("core.errors.fields.invalid", locale: :th))
  end

  it "redirects back with translated upstream errors, including a base error for an unknown field" do
    token = form_token
    stub_upstream(:post, "/invoices", "validation.json", status: 422)

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "10.00", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response).to redirect_to("/#{locale}/billing/invoices/new")
    follow_redirect(headers.fetch("Cookie"))
    errors = page_props.fetch("errors")
    expect(errors["customerName"]).to eq(I18n.t("core.errors.fields.too_long"))
    expect(errors["status"]).to eq(I18n.t("core.errors.fields.invalid"))
    expect(errors["total"]).to eq(I18n.t("core.errors.fields.invalid"))
    expect(errors["base"]).to eq(I18n.t("core.errors.fields.taken"))
  end

  it "redirects back with a base error when the upstream answers 409" do
    token = form_token
    stub_upstream(:post, "/invoices", "conflict.json", status: 409)

    post "/#{locale}/billing/invoices",
         params: { customerName: "Ada", status: "open", total: "10.00", token: token },
         headers: headers

    expect(response).to have_http_status(:see_other)
    expect(response).to redirect_to("/#{locale}/billing/invoices/new")
    follow_redirect(headers.fetch("Cookie"))
    expect(page_props.dig("errors", "base")).to eq(I18n.t("core.errors.fields.conflict"))
  end
end
