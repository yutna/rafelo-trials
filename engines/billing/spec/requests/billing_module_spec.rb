require_relative "../rails_helper"

RSpec.describe "Billing module", type: :request do
  before { Rails.application.routes.routes }

  def page_props
    JSON.parse(response.body[/<script[^>]*data-page="app"[^>]*>(.*?)<\/script>/m, 1]).fetch("props")
  end

  it "is registered with its navigation metadata, permission prefix, and root route" do
    entry = Rafelo::Core::Modules.fetch(:billing)

    expect(entry.path).to eq("/billing")
    expect(entry.permission_prefixes).to eq([ "billing" ])
    expect(entry.nav).to include(label_key: "billing.nav.title", icon: "receipt")
    expect(entry.flag).to be_nil
    expect(entry.root_route?).to be(true)
  end

  it "declares the invoice permissions in its manifest" do
    manifest = Rafelo::Core::PermissionManifest.load_file(
      Rails.root.join("engines/billing/config/permissions.yml").to_s,
      display_path: "engines/billing/config/permissions.yml"
    )

    expect(manifest.prefixes).to eq([ "billing" ])
    expect(manifest.keys).to eq([
      "billing:invoice:read",
      "billing:invoice:create",
      "billing:invoice:delete"
    ])
  end

  it "has its navigation label in every configured locale" do
    expect(I18n.t("billing.nav.title", locale: :en, fallback: false)).to eq("Billing")
    expect(I18n.t("billing.nav.title", locale: :th, fallback: false)).to eq("การเรียกเก็บเงิน")
  end

  it "appears in the visible navigation when the viewer may read invoices" do
    get "/en", headers: auth_headers(grants: [ RafeloTrials::Billing::Permissions::INVOICE_READ ])

    expect(response).to have_http_status(:ok)
    expect(page_props.fetch("nav").map { |entry| entry["key"] }).to include("billing")
  end
end
