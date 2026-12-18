require_relative "rails_helper"

RSpec.describe "Billing module" do
  let(:entry) { Rafelo::Core::Modules.fetch(:billing) }

  it "registers its path, permission prefix and navigation metadata" do
    expect(entry.engine).to eq(RafeloTrials::Billing::Engine)
    expect(entry.path).to eq("/billing")
    expect(entry.permission_prefixes).to eq([ "billing" ])
    expect(entry.nav).to include(order: 30, label_key: "billing.nav.title", icon: "receipt")
  end

  it "declares the invoices page, root route and read, create and delete permissions" do
    expect(RafeloTrials::Billing::Engine.routes.routes).not_to be_empty
    expect(entry.root_route?).to be(true)
    expect(entry.permission_keys).to eq(
      [ "billing:invoice:read", "billing:invoice:create", "billing:invoice:delete" ]
    )
    expect(YAML.safe_load_file(RafeloTrials::Billing::Engine.root.join("config/permissions.yml")))
      .to eq("billing" => { "invoice" => [ "read", "create", "delete" ] })
  end

  it "labels its navigation entry in every configured locale" do
    labels = Rafelo::Core::Locales.available.to_h do |locale|
      [ locale.to_sym, I18n.t("billing.nav.title", locale: locale, fallback: false) ]
    end

    expect(labels).to eq(en: "Billing", th: "การเรียกเก็บเงิน")
  end
end
