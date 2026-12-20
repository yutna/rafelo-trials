require_relative "../rails_helper"

RSpec.describe "Billing module", type: :request do
  it "serves no page and makes no upstream call" do
    get "/en/billing", headers: auth_headers

    expect(response).to have_http_status(:not_found)
    expect(a_request(:any, /localhost:4000/)).not_to have_been_made
  end

  it "keeps the billing navigation entry out of visible navigation" do
    get "/en", headers: auth_headers(grants: [ "*" ])
    page = JSON.parse(response.body[/<script[^>]*data-page="app"[^>]*>(.*?)<\/script>/m, 1])

    expect(page.dig("props", "nav").map { |item| item["key"] }).not_to include("billing")
  end
end
