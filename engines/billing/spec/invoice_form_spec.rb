require_relative "rails_helper"

RSpec.describe RafeloTrials::Billing::InvoiceForm do
  def form(**attributes)
    described_class.new(
      { customer_name: "Ada", status: "open", total: "1250.50" }.merge(attributes)
    )
  end

  it "accepts valid input and converts the total into minor units" do
    valid = form

    expect(valid).to be_valid
    expect(valid.payload).to eq(
      customer_name: "Ada",
      status: "open",
      total_minor: 125050,
      currency: "THB"
    )
  end

  it "rejects blank fields and an unknown status" do
    invalid = form(customer_name: "", status: "bogus", total: "")

    expect(invalid).not_to be_valid
    expect(invalid.error_messages).to eq(
      "customerName" => I18n.t("core.errors.fields.blank"),
      "status" => I18n.t("core.errors.fields.invalid"),
      "total" => I18n.t("core.errors.fields.blank")
    )
  end

  it "rejects malformed totals" do
    [ "-1", "12.345", "abc", "1,000" ].each do |total|
      expect(form(total: total)).not_to be_valid, total
    end
  end

  it "maps upstream total_minor and unknown field codes" do
    expect(form.translate("total_minor" => :invalid, "mystery" => :taken)).to eq(
      "total" => I18n.t("core.errors.fields.invalid"),
      "base" => I18n.t("core.errors.fields.taken")
    )
  end
end
