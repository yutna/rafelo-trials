require "rails_helper"

RSpec.describe "Billing module" do
  it "registers its navigation entry and permission prefix" do
    entry = Rafelo::Core::Modules.fetch(:billing)

    expect(entry.engine).to eq(RafeloTrials::Billing::Engine)
    expect(entry.path).to eq("/billing")
    expect(entry.permission_prefixes).to eq([ "billing" ])
    expect(entry.nav).to eq({ order: 30, label_key: "billing.nav.title", icon: "receipt" })
    expect(I18n.t("billing.nav.title", locale: :en)).to eq("Billing")
    expect(I18n.t("billing.nav.title", locale: :th)).to eq("การเรียกเก็บเงิน")
  end

  it "has no permission resources, routes, or upstream declarations yet" do
    manifest = Rafelo::Core::PermissionManifest.load_file(
      Rails.root.join("engines/billing/config/permissions.yml").to_s
    )

    expect(manifest.data).to eq({ "billing" => {} })
    expect(manifest.keys).to be_empty
    expect(RafeloTrials::Billing::Engine.routes.routes).to be_empty
  end
end
