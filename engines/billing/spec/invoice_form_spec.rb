require "rails_helper"

RSpec.describe RafeloTrials::Billing::InvoiceForm do
  def form(**attributes)
    described_class.new({ customer_name: "Ada", status: "open", total: "120.50" }.merge(attributes))
  end

  it "turns a valid typed total into minor units for the upstream payload" do
    invoice_form = form

    expect(invoice_form).to be_valid
    expect(invoice_form.error_messages).to eq({})
    expect(invoice_form.payload).to eq(
      customer_name: "Ada",
      status: "open",
      total_minor: 12_050,
      currency: "THB"
    )
    expect(form(total: "7").total_minor).to eq(700)
    expect(form(total: "0.5").total_minor).to eq(50)
  end

  it "reports shape errors with field keys and translated messages" do
    expect(form(customer_name: "").tap(&:valid?).error_messages)
      .to include("customerName" => "can't be blank")
    expect(form(customer_name: "x" * 81).tap(&:valid?).error_messages)
      .to include("customerName" => "is too long")
    expect(form(status: "").tap(&:valid?).error_messages)
      .to include("status" => "can't be blank")
    expect(form(status: "draft").tap(&:valid?).error_messages)
      .to include("status" => "is not valid")
    expect(form(total: "").tap(&:valid?).error_messages)
      .to include("total" => "can't be blank")
  end

  it "rejects negative, non-numeric, and too-precise totals" do
    %w[abc -1 10.123 1e2].each do |invalid_total|
      invoice_form = form(total: invalid_total)

      expect(invoice_form).not_to be_valid
      expect(invoice_form.error_messages).to include("total" => "is not valid")
      expect(invoice_form.total_minor).to be_nil
    end
  end
end
