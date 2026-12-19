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

  it "declares the invoice read, create and delete permissions" do
    expect(YAML.safe_load_file(engine.root.join("config/permissions.yml")))
      .to eq("billing" => { "invoice" => [ "read", "create", "delete" ] })
    expect(entry.permission_keys).to eq(
      [ "billing:invoice:read", "billing:invoice:create", "billing:invoice:delete" ]
    )
    expect(RafeloTrials::Billing::Permissions::INVOICE_READ).to eq("billing:invoice:read")
    expect(RafeloTrials::Billing::Permissions::INVOICE_CREATE).to eq("billing:invoice:create")
    expect(RafeloTrials::Billing::Permissions::INVOICE_DELETE).to eq("billing:invoice:delete")
  end

  it "mounts the invoices index as its root route" do
    names = engine.routes.routes.map(&:name)
    expect(names).to include("invoices", "new_invoice", "invoice", "root")
    expect(entry.root_route?).to be(true)
  end
end
