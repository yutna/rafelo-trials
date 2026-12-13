# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoiceForm < Rafelo::Core::Form
      STATUSES = %w[open paid cancelled].freeze
      CURRENCY = "THB"
      TOTAL_FORMAT = /\A\d{1,9}(?:\.\d{1,2})?\z/

      attribute :customer_name, :string
      attribute :status, :string
      attribute :total, :string

      validates :customer_name, presence: true, length: { maximum: 120 }
      validates :status, inclusion: { in: STATUSES }
      validates :total, presence: true
      validate :total_is_an_amount

      def payload
        {
          customer_name: customer_name.to_s.strip,
          status: status,
          total_minor: total_minor,
          currency: CURRENCY
        }
      end

      private

      def total_is_an_amount
        return if total.blank? || TOTAL_FORMAT.match?(total.to_s)

        errors.add(:total, :invalid)
      end

      def total_minor
        (BigDecimal(total.to_s) * (10**Rafelo::Core::Money.exponent(CURRENCY))).to_i
      rescue ArgumentError, TypeError
        nil
      end
    end
  end
end
