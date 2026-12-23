require_relative "rails_helper"

RSpec.describe RafeloTrials::Billing::Invoice do
  it "is an immutable value object carrying the customer's contact email" do
    invoice = described_class.new(
      id: "inv-1",
      number: "INV-1000",
      customer_name: "Ada",
      customer_email: "ada@example.com",
      status: "draft",
      total_minor: 125_000,
      currency: "THB",
      issued_on: "2026-01-01"
    )

    expect(invoice.customer_email).to eq("ada@example.com")
    expect(invoice.frozen?).to be(true)
  end
end

RSpec.describe RafeloTrials::Billing::InvoicesGateway do
  def gateway
    described_class.new(
      token_provider: Struct.new(:token, :service?).new("access", false),
      budget: Rafelo::Core::CallBudget.new(api: 1),
      request_id: "request-1",
      trace_id: "trace-1"
    )
  end

  def stub_invoices(items)
    stub_request(:get, "http://localhost:4000/invoices")
      .with(query: { page: 1, per_page: 100 })
      .to_return(
        status: 200,
        body: { items: items, pagination: { total: items.length } }.to_json,
        headers: { "Content-Type" => "application/json" }
      )
  end

  def item(overrides = {})
    {
      "id" => "inv-1",
      "number" => "INV-1000",
      "customer" => { "id" => "1", "name" => "Ada" },
      "customer_email" => "ada@example.com",
      "status" => "draft",
      "total_minor" => 125_000,
      "currency" => "THB",
      "issued_on" => "2026-01-01"
    }.merge(overrides)
  end

  it "maps the flat customer_email into the invoice" do
    stub_invoices([ item ])

    page = gateway.list(page: 1, per_page: 100)

    expect(page.items.first).to eq(
      RafeloTrials::Billing::Invoice.new(
        id: "inv-1",
        number: "INV-1000",
        customer_name: "Ada",
        customer_email: "ada@example.com",
        status: "draft",
        total_minor: 125_000,
        currency: "THB",
        issued_on: "2026-01-01"
      )
    )
  end

  it "requires a flat customer_email and does not read a nested customer email" do
    nested = item.except("customer_email")
      .merge("customer" => { "id" => "1", "name" => "Ada", "email" => "ada@example.com" })
    stub_invoices([ nested ])

    expect { gateway.list(page: 1, per_page: 100) }.to raise_error(KeyError)
  end
end
