# frozen_string_literal: true

module RafeloTrials::Billing
  class InvoicePolicy < Rafelo::Core::BasePolicy
    def index? = permissions.allows?(RafeloTrials::Billing::Permissions::INVOICE_READ)
  end
end
