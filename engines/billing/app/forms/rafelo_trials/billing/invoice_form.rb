# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoiceForm < Rafelo::Core::Form
      CURRENCY = "THB"
      STATUSES = %w[open paid cancelled].freeze

      attribute :customer_name, :string
      attribute :status, :string
      attribute :total_minor, :integer

      validates :customer_name, presence: true, length: { maximum: 80 }
      validates :status, inclusion: { in: STATUSES }
      validates :total_minor, numericality: { only_integer: true, greater_than: 0 }

      def payload
        super.merge(currency: CURRENCY)
      end
    end
  end
end
