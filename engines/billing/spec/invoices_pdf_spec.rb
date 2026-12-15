require_relative "rails_helper"

RSpec.describe RafeloTrials::Billing::InvoicesPdf do
  let(:invoices) do
    [
      RafeloTrials::Billing::Invoice.new(
        id: "1", number: "INV-1000", status: "paid", total_minor: 100_000,
        currency: "THB", issued_on: Date.new(2026, 1, 1)
      ),
      RafeloTrials::Billing::Invoice.new(
        id: "2", number: "INV-1001", status: "issued", total_minor: 123_456,
        currency: "THB", issued_on: Date.new(2026, 2, 2)
      )
    ]
  end

  it "renders a PDF with a title, rows, and the total at the bottom" do
    pdf = described_class.render(invoices, locale: :en)

    expect(pdf).to start_with("%PDF-1.4")
    expect(pdf).to include("Invoices")
    expect(pdf).to include("INV-1000")
    expect(pdf).to include("INV-1001")
    expect(pdf).to include("Total: 2,234.56 THB")
    expect(pdf.index("Total:")).to be > pdf.index("INV-1001")
  end

  it "formats invoice dates in the viewer locale through DateFormatter" do
    pdf = described_class.render(invoices, locale: :th)

    expect(pdf).to include("2569")
  end

  it "keeps the total on the last page when the list spans pages" do
    many = Array.new(85) do |index|
      RafeloTrials::Billing::Invoice.new(
        id: index.to_s, number: "INV-#{index}", status: "paid", total_minor: 100,
        currency: "THB", issued_on: Date.new(2026, 1, 1)
      )
    end

    pdf = described_class.render(many, locale: :en)

    expect(pdf.scan("Total:").length).to eq(1)
    expect(pdf.index("Total:")).to be > pdf.index("INV-84")
    expect(pdf.scan("/Type /Page ").length).to eq(3)
  end
end
