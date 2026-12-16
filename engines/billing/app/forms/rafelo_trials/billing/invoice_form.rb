# frozen_string_literal: true

module RafeloTrials::Billing
  # Shape-only validation for the invoice create form; business rules stay upstream (BE-13).
  class InvoiceForm < Rafelo::Core::Form
    STATUSES = %w[open paid cancelled].freeze
    TOTAL_FORMAT = /\A\d+(?:\.\d{1,2})?\z/

    attribute :customer_name, :string
    attribute :status, :string
    attribute :total, :string

    validates :customer_name, presence: true, length: { maximum: 80 }
    validates :status, inclusion: { in: STATUSES }
    validates :total, presence: true, format: { with: TOTAL_FORMAT }
  end
end
