# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoiceForm < Rafelo::Core::Form
      STATUSES = %w[open paid cancelled].freeze
      CURRENCY = "THB"

      attribute :customer_name, :string
      attribute :status, :string
      attribute :total, :string

      validates :customer_name, presence: true, length: { maximum: 80 }
      validates :status, presence: true
      validates :status, inclusion: { in: STATUSES }, allow_blank: true
      validates :total, presence: true
      validate :total_is_amount

      def payload
        {
          customer_name: customer_name.to_s.strip,
          status: status.to_s,
          total_minor: total_minor,
          currency: CURRENCY
        }
      end

      private

      def total_is_amount
        return if total.blank?

        errors.add(:total, :invalid) unless total.match?(/\A\d+(?:\.\d{1,2})?\z/)
      end

      def total_minor
        whole, fraction = total.to_s.split(".")
        (whole.to_i * 100) + fraction.to_s.ljust(2, "0").to_i
      end
    end
  end
end
