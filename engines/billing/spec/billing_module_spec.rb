require_relative "rails_helper"

RSpec.describe "Billing module" do
  let(:entry) { Rafelo::Core::Modules.fetch(:billing) }

  it "registers its path, permission prefix and navigation metadata" do
    expect(entry.engine).to eq(RafeloTrials::Billing::Engine)
    expect(entry.path).to eq("/billing")
    expect(entry.permission_prefixes).to eq([ "billing" ])
    expect(entry.nav).to include(order: 30, label_key: "billing.nav.title", icon: "receipt")
  end

  it "has no pages, routes or permission resources yet" do
    expect(RafeloTrials::Billing::Engine.routes.routes).to be_empty
    expect(entry.root_route?).to be(false)
    expect(entry.permission_keys).to be_empty
    expect(YAML.safe_load_file(RafeloTrials::Billing::Engine.root.join("config/permissions.yml"))).to eq("billing" => {})
  end

  it "labels its navigation entry in every configured locale" do
    labels = Rafelo::Core::Locales.available.to_h do |locale|
      [ locale.to_sym, I18n.t("billing.nav.title", locale: locale, fallback: false) ]
    end

    expect(labels).to eq(en: "Billing", th: "การเรียกเก็บเงิน")
  end
end
