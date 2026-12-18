# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicePolicy < Rafelo::Core::BasePolicy
      def index? = permissions.allows?(RafeloTrials::Billing::Permissions::INVOICE_READ)
      def destroy? = permissions.allows?(RafeloTrials::Billing::Permissions::INVOICE_DELETE)
      def new? = permissions.allows?(RafeloTrials::Billing::Permissions::INVOICE_CREATE)
      def create? = new?
    end
  end
end
