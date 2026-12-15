# frozen_string_literal: true

require "bigdecimal"

module RafeloTrials
  module Billing
    class InvoiceForm < Rafelo::Core::Form
      STATUSES = %w[open paid cancelled].freeze
      TOTAL = /\A\d+(\.\d{1,2})?\z/

      attribute :customer_name, :string
      attribute :status, :string
      attribute :total, :string

      validates :customer_name, presence: true, length: { maximum: 80 }
      validates :status, inclusion: { in: STATUSES }
      validates :total, presence: true
      validates :total, format: { with: TOTAL }, allow_blank: true

      def payload
        {
          customer_name: customer_name.strip,
          status: status,
          total_minor: total_minor
        }
      end

      # The form takes the amount in major units; the upstream owns currency.
      def total_minor
        (BigDecimal(total.to_s.strip) * 100).round
      end
    end
  end
end
