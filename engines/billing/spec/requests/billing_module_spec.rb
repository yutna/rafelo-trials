require_relative "../rails_helper"

RSpec.describe "Billing module", type: :request do
  before { Rails.application.routes.routes }

  def page_props
    JSON.parse(response.body[/<script[^>]*data-page="app"[^>]*>(.*?)<\/script>/m, 1]).fetch("props")
  end

  it "is registered with its navigation metadata and permission prefix" do
    entry = Rafelo::Core::Modules.fetch(:billing)

    expect(entry.path).to eq("/billing")
    expect(entry.permission_prefixes).to eq([ "billing" ])
    expect(entry.nav).to include(label_key: "billing.nav.title", icon: "receipt")
    expect(entry.flag).to be_nil
    expect(entry.root_route?).to be(false)
  end

  it "owns an empty permissions manifest until its first page declares a resource" do
    manifest = Rafelo::Core::PermissionManifest.load_file(
      Rails.root.join("engines/billing/config/permissions.yml").to_s,
      display_path: "engines/billing/config/permissions.yml"
    )

    expect(manifest.prefixes).to eq([ "billing" ])
    expect(manifest.keys).to be_empty
  end

  it "has its navigation label in every configured locale" do
    expect(I18n.t("billing.nav.title", locale: :en, fallback: false)).to eq("Billing")
    expect(I18n.t("billing.nav.title", locale: :th, fallback: false)).to eq("การเรียกเก็บเงิน")
  end

  it "stays out of the visible navigation even with wildcard grants" do
    get "/en", headers: auth_headers(grants: [ "*" ])

    expect(response).to have_http_status(:ok)
    expect(page_props.fetch("nav").map { |entry| entry["key"] }).not_to include("billing")
  end

  it "serves no page and makes no upstream call yet" do
    get "/en/billing", headers: auth_headers(grants: [ "*" ])

    expect(response).to have_http_status(:not_found)
    expect(a_request(:any, /localhost:4000|127\.0\.0\.1:4000/)).not_to have_been_made
  end
end
