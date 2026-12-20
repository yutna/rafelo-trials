require_relative "rails_helper"

RSpec.describe RafeloTrials::Billing::Engine do
  let(:entry) { Rafelo::Core::Modules.fetch(:billing) }

  it "registers its own path, permission prefix, and navigation metadata" do
    expect(entry.engine).to eq(described_class)
    expect(entry.path).to eq("/billing")
    expect(entry.permission_prefixes).to eq([ "billing" ])
    expect(entry.nav).to eq(order: 30, label_key: "billing.nav.title", icon: "receipt")
  end

  it "translates its navigation label in every configured locale" do
    expect(I18n.t("billing.nav.title", locale: :en)).to eq("Billing")
    expect(I18n.t("billing.nav.title", locale: :th)).to eq("การเรียกเก็บเงิน")
  end

  it "declares its permission prefix and the invoice read, create, and delete permissions" do
    manifest = Rafelo::Core::PermissionManifest.load_file(described_class.root.join("config/permissions.yml").to_s)

    expect(manifest.prefixes).to eq([ "billing" ])
    expect(manifest.keys).to eq([ "billing:invoice:read", "billing:invoice:create", "billing:invoice:delete" ])
    expect(RafeloTrials::Billing::Permissions::INVOICE_READ).to eq("billing:invoice:read")
    expect(RafeloTrials::Billing::Permissions::INVOICE_CREATE).to eq("billing:invoice:create")
    expect(RafeloTrials::Billing::Permissions::INVOICE_DELETE).to eq("billing:invoice:delete")
  end

  it "has routes for its invoices page" do
    expect(described_class.routes.routes.filter_map(&:name)).to include("invoices", "invoice", "new_invoice", "root")
  end
end
