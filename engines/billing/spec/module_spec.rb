require_relative "rails_helper"

RSpec.describe "billing module" do
  let(:entry) { Rafelo::Core::Modules.fetch(:billing) }
  let(:engine) { RafeloTrials::Billing::Engine }

  it "registers the module with its navigation metadata and permission prefix" do
    expect(entry.key).to eq(:billing)
    expect(entry.engine).to eq(engine)
    expect(entry.path).to eq("/billing")
    expect(entry.permission_prefixes).to eq([ "billing" ])
    expect(entry.nav).to eq(order: 30, label_key: "billing.nav.title", icon: "receipt")
  end

  it "provides its navigation label in every configured locale" do
    expect(I18n.t("billing.nav.title", locale: :en, fallback: false)).to eq("Billing")
    expect(I18n.t("billing.nav.title", locale: :th, fallback: false)).to eq("การเรียกเก็บเงิน")
  end

  it "declares an empty billing permission manifest" do
    expect(YAML.safe_load_file(engine.root.join("config/permissions.yml"))).to eq("billing" => {})
    expect(entry.permission_keys).to be_empty
  end

  it "draws no routes yet" do
    expect(engine.routes.routes).to be_empty
    expect(entry.root_route?).to be(false)
  end
end
