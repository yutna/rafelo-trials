require_relative "../rails_helper"

RSpec.describe "Billing module", type: :request do
  it "serves no page and makes no upstream call" do
    get "/en/billing", headers: auth_headers

    expect(response).to have_http_status(:not_found)
    expect(a_request(:any, /localhost:4000/)).not_to have_been_made
  end
end
