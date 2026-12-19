# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoiceForm < Rafelo::Core::Form
      STATUSES = %w[open paid cancelled].freeze

      attribute :customer_name, :string
      attribute :status, :string
      attribute :total, :string

      validates :customer_name, presence: true, length: { maximum: 80 }
      validates :status, presence: true, inclusion: { in: STATUSES, allow_blank: true }
      validates :total, presence: true,
                        numericality: { greater_than_or_equal_to: 0, allow_blank: true }
    end
  end
end
