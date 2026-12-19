# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoiceForm < Rafelo::Core::Form
      CURRENCY = "THB"
      STATUSES = %w[open paid cancelled].freeze
      EXPONENT = Rafelo::Core::Money.exponent(CURRENCY)
      TOTAL_PATTERN = /\A\d+(?:\.\d{1,#{EXPONENT}})?\z/

      attribute :customer_name, :string
      attribute :status, :string
      attribute :total, :string

      validates :customer_name, presence: true, length: { maximum: 80 }
      validates :status, presence: true, inclusion: { in: STATUSES, allow_blank: true }
      validates :total, presence: true
      validate :total_format

      def payload
        {
          customer_name: customer_name.to_s.strip,
          status: status,
          total_minor: total_minor,
          currency: CURRENCY
        }
      end

      def translate(field_codes)
        super(field_codes.to_h.transform_keys { |field| field.to_s == "total_minor" ? "total" : field })
      end

      private

      def total_format
        return if total.blank?
        return if total.to_s.strip.match?(TOTAL_PATTERN)

        errors.add(:total, :invalid)
      end

      def total_minor
        whole, fraction = total.to_s.strip.split(".", 2)
        scale = 10**EXPONENT
        whole.to_i * scale + fraction.to_s.ljust(EXPONENT, "0").to_i
      end
    end
  end
end
