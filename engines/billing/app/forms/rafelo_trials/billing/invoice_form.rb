# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoiceForm < Rafelo::Core::Form
      attribute :customer_name, :string
      attribute :status, :string
      attribute :total, :string

      validates :customer_name, presence: true, length: { maximum: 80 }
      validates :status, inclusion: { in: %w[open paid cancelled] }
      validates :total, presence: true
      validate :total_is_an_amount

      def payload
        {
          customer_name: customer_name,
          status: status,
          total_minor: total_minor,
          currency: InvoiceCurrency::CODE
        }
      end

      private

      def total_is_an_amount
        return if total.blank? || total_pattern.match?(total)

        errors.add(:total, :invalid)
      end

      def total_pattern
        exponent = InvoiceCurrency.exponent
        return /\A\d+\z/ if exponent.zero?

        /\A\d+(?:\.\d{1,#{exponent}})?\z/
      end

      def total_minor
        exponent = InvoiceCurrency.exponent
        major, fraction = total.split(".", 2)
        fraction = fraction.to_s.ljust(exponent, "0")
        major.to_i * (10**exponent) + fraction.to_i
      end
    end
  end
end
