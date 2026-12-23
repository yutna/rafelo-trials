# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoiceForm < Rafelo::Core::Form
      CURRENCY = "THB"
      STATUSES = %w[open paid cancelled].freeze
      MAX_CUSTOMER_NAME_LENGTH = 80
      EXPONENT = Rafelo::Core::Money.exponent(CURRENCY)
      TOTAL_FORMAT = /\A\d+(?:\.\d{1,#{EXPONENT}})?\z/
      MAX_MINOR = (2**53) - 1

      attribute :customer_name, :string
      attribute :status, :string
      attribute :total, :string

      validate :normalize_inputs

      validates :customer_name, presence: true, length: { maximum: MAX_CUSTOMER_NAME_LENGTH }
      validates :status, presence: true, inclusion: { in: STATUSES }, allow_blank: true
      validates :total, presence: true, format: { with: TOTAL_FORMAT }, allow_blank: true
      validate :total_within_safe_integer

      def payload
        {
          customer_name: customer_name.to_s,
          status: status.to_s,
          total_minor: total_minor,
          currency: CURRENCY
        }
      end

      def translate(field_codes)
        mapped = field_codes.to_h.each_with_object({}) do |(field, code), out|
          out[field.to_s == "total_minor" ? "total" : field] = code
        end
        super(mapped)
      end

      private

      def normalize_inputs
        self.customer_name = customer_name.to_s.strip
        self.status = status.to_s.strip
        self.total = total.to_s.strip
      end

      def total_minor
        whole, fraction = total.to_s.split(".", 2)
        whole.to_i * (10**EXPONENT) + fraction.to_s.ljust(EXPONENT, "0").to_i
      end

      def total_within_safe_integer
        return unless total.to_s.match?(TOTAL_FORMAT)

        errors.add(:total, :invalid) if total_minor > MAX_MINOR
      end
    end
  end
end
