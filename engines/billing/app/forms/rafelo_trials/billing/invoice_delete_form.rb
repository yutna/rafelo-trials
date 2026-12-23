# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoiceDeleteForm < Rafelo::Core::Form
      attribute :id, :string

      validates :id, presence: true
    end
  end
end
