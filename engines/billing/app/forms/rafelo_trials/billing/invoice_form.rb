# frozen_string_literal: true

module RafeloTrials::Billing
  class InvoiceForm < Rafelo::Core::Form
    STATUSES = %w[open paid cancelled].freeze

    attribute :customer_name, :string
    attribute :status, :string
    attribute :total, :string

    validates :customer_name, presence: true, length: { maximum: 80 }
    validates :status, presence: true
    validates :status, inclusion: { in: STATUSES }, allow_blank: true
    validates :total, presence: true
    validate :total_is_an_amount

    def payload
      {
        customer_name: customer_name.to_s.strip,
        status: status.to_s,
        total_minor: total_minor,
        currency: InvoiceCurrency::CODE
      }
    end

    private

    def total_is_an_amount
      return if total.blank? || total_pattern.match?(total.to_s)

      errors.add(:total, :invalid)
    end

    def total_pattern
      exponent = InvoiceCurrency.exponent
      return /\A\d+\z/ if exponent.zero?

      /\A\d+(?:\.\d{1,#{exponent}})?\z/
    end

    def total_minor
      exponent = InvoiceCurrency.exponent
      major, fraction = total.to_s.split(".", 2)
      fraction = fraction.to_s.ljust(exponent, "0")
      major.to_i * (10**exponent) + fraction.to_i
    end
  end
end
