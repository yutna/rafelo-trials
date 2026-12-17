require_relative "rails_helper"

RSpec.describe RafeloTrials::Billing do
  it "registers the billing product module with its nav entry and invoice permissions" do
    entry = Rafelo::Core::Modules.fetch(:billing)

    expect(entry.path).to eq("/billing")
    expect(entry.permission_prefixes).to eq([ "billing" ])
    expect(entry.nav).to eq(order: 30, label_key: "billing.nav.title", icon: "receipt")
    expect(entry.root_route?).to be(true)
    expect(I18n.t("billing.nav.title", locale: :en, fallback: false)).to eq("Billing")
    expect(I18n.t("billing.nav.title", locale: :th, fallback: false)).to eq("การเรียกเก็บเงิน")
    expect(YAML.safe_load_file(Rails.root.join("engines/billing/config/permissions.yml"))).to eq(
      "billing" => { "invoice" => [ "read", "create", "delete" ] }
    )
    expect(RafeloTrials::Billing::Permissions::INVOICE_READ).to eq("billing:invoice:read")
    expect(RafeloTrials::Billing::Permissions::INVOICE_CREATE).to eq("billing:invoice:create")
    expect(RafeloTrials::Billing::Permissions::INVOICE_DELETE).to eq("billing:invoice:delete")
  end
end
