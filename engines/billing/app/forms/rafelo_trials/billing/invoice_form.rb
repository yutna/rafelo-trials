# frozen_string_literal: true

module RafeloTrials::Billing
  class InvoiceForm < Rafelo::Core::Form
    STATUSES = %w[open paid cancelled].freeze
    CURRENCY = "THB"
    EXPONENT = Rafelo::Core::Money.exponent(CURRENCY)
    MAX_CUSTOMER_NAME = 80

    attribute :customer_name, :string
    attribute :status, :string
    attribute :total, :string

    validates :customer_name, presence: true, length: { maximum: MAX_CUSTOMER_NAME }
    validates :status, presence: true
    validates :total, presence: true
    validate :status_is_allowed
    validate :total_is_valid_amount

    def payload
      {
        customer_name: customer_name.to_s,
        status: status.to_s,
        total_minor: total_minor,
        currency: CURRENCY
      }
    end

    def total_minor
      value = total.to_s.strip
      return nil unless valid_total_amount?(value)

      whole, fraction = value.split(".", 2)
      (whole.to_i * (10**EXPONENT)) + fraction.to_s.ljust(EXPONENT, "0").to_i
    end

    private

    def status_is_allowed
      return if status.blank? || STATUSES.include?(status)

      errors.add(:status, :invalid)
    end

    def total_is_valid_amount
      return if total.blank? || valid_total_amount?(total.to_s.strip)

      errors.add(:total, :invalid)
    end

    def valid_total_amount?(value)
      return false unless value.match?(/\A\d+(?:\.\d+)?\z/)

      decimals = value.include?(".") ? value.split(".", 2).last.length : 0
      decimals <= EXPONENT
    end
  end
end
