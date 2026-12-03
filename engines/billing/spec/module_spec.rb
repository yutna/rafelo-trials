require "rails_helper"

RSpec.describe "Billing module" do
  it "registers its path, permission prefix, and navigation entry" do
    entry = Rafelo::Core::Modules.fetch(:billing)

    expect(entry.key).to eq(:billing)
    expect(entry.path).to eq("/billing")
    expect(entry.permission_prefixes).to eq([ "billing" ])
    expect(entry.nav).to eq(order: 30, label_key: "billing.nav.title", icon: "receipt")
  end

  it "declares the invoice permissions it will check" do
    expect(RafeloTrials::Billing::Permissions::INVOICE_READ).to eq("billing:invoice:read")
    expect(RafeloTrials::Billing::Permissions::INVOICE_CREATE).to eq("billing:invoice:create")
  end

  it "names the module in every configured locale" do
    expect(I18n.t("billing.nav.title", locale: :en)).to eq("Billing")
    expect(I18n.t("billing.nav.title", locale: :th)).to eq("การเรียกเก็บเงิน")
  end

  it "has no routes yet, so navigation waits for the first page" do
    entry = Rafelo::Core::Modules.fetch(:billing)

    expect(RafeloTrials::Billing::Engine.routes.routes).to be_empty
    expect(entry.root_route?).to be(false)
  end
end
