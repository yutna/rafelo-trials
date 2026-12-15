require "rails_helper"

RSpec.describe RafeloTrials::Billing::InvoiceForm do
  it "accepts a valid invoice and converts the total to minor units" do
    form = described_class.new(
      customer_name: "  Ada  ", status: "open", total: "1250.00", token: "one-time"
    )

    expect(form).to be_valid
    expect(form.payload).to eq(customer_name: "Ada", status: "open", total_minor: 125_000)
    expect(form.total_minor).to eq(125_000)
  end

  it "reports blank, too-long, invalid-status, and invalid-total errors" do
    form = described_class.new(customer_name: "a" * 81, status: "draft", total: "abc")

    expect(form).not_to be_valid
    expect(form.error_messages).to include(
      "customerName" => "is too long",
      "status" => "is not valid",
      "total" => "is not valid"
    )

    blank = described_class.new(customer_name: "", status: "open", total: "")

    expect(blank).not_to be_valid
    expect(blank.error_messages).to include(
      "customerName" => "can't be blank",
      "total" => "can't be blank"
    )
  end
end
