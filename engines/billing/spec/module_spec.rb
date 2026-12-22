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

  it "declares its permission prefix with no placeholder resource" do
    manifest = Rafelo::Core::PermissionManifest.load_file(
      engine.root.join("config/permissions.yml").to_s
    )

    expect(manifest.prefixes).to eq([ "billing" ])
    expect(manifest.keys).to be_empty
  end

  it "declares only the kernel dependencies" do
    package = YAML.safe_load_file(engine.root.join("package.yml").to_s)

    expect(package.fetch("dependencies")).to eq([ "engines/core", "engines/design_system" ])
  end

  it "has no root route or pages yet" do
    expect(entry.root_route?).to be(false)
    expect(engine.routes.routes).to be_empty
  end
end
