require_relative "rails_helper"

RSpec.describe "Billing module" do
  let(:engine) { RafeloTrials::Billing::Engine }
  let(:entry) { Rafelo::Core::Modules.fetch(:billing) }

  it "registers its own path, permission prefix, and navigation metadata" do
    expect(entry.engine).to eq(engine)
    expect(entry.path).to eq("/billing")
    expect(entry.permission_prefixes).to eq([ "billing" ])
    expect(entry.nav).to eq(order: 30, label_key: "billing.nav.title", icon: "receipt")
  end

  it "translates its navigation label in every configured locale" do
    expect(I18n.t("billing.nav.title", locale: :en)).to eq("Billing")
    expect(I18n.t("billing.nav.title", locale: :th)).to eq("การเรียกเก็บเงิน")
  end

  it "declares its permission prefix and the invoice read, create, and delete permissions" do
    manifest = Rafelo::Core::PermissionManifest.load_file(
      engine.root.join("config/permissions.yml").to_s
    )

    expect(manifest.prefixes).to eq([ "billing" ])
    expect(manifest.keys).to eq(
      [ "billing:invoice:read", "billing:invoice:create", "billing:invoice:delete" ]
    )
  end

  it "has routes for its invoices pages" do
    expect(engine.routes.routes.filter_map(&:name)).to include(
      "invoices", "new_invoice", "invoice", "root"
    )
  end
end
