require "rails_helper"

RSpec.describe "billing/invoices", type: :request do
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

  def form_token(headers, path)
    get path, headers: headers
    PageMatchers.page_of(response).dig("props", "meta", "formToken")
  end

it "renders the index page contract at the maximum page size" do
  headers = sign_in_with([ "billing:invoice:read" ])
  fixture = JSON.parse(
    Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json").read
  )
  items = fixture.fetch("items")
  total = fixture.dig("pagination", "total")
  stub_request(:get, "#{upstream_base_url}/invoices")
    .with(query: { page: "1", per_page: Rafelo::Core::ListQuery.max_per_page.to_s })
    .to_return(status: 200, body: { items: items, pagination: { total: total } }.to_json,
               headers: { "Content-Type" => "application/json" })

  expect { get "/#{locale}/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}", headers: headers }.to within_budgets("billing/invoices/index")
  expect(response).to have_http_status(:ok)
  expect(response).to match_page_schema("billing/invoices/index")
  expect(response).to be_within_props_budget("billing/invoices/index")
  expect(response).to have_resolvable_hrefs("billing/invoices/index")
  expect(response).to match_policy_capabilities("billing/invoices/index")
  expect(PageMatchers.page_of(response).dig("props", "pagination", "total")).to eq(total)
end
  end
