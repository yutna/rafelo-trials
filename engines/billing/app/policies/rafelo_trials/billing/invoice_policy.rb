# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicePolicy < Rafelo::Core::BasePolicy
      def index?
        permissions.allows?(RafeloTrials::Billing::Permissions::INVOICE_READ)
      end

      def show? = index?

      def new?
        permissions.allows?(RafeloTrials::Billing::Permissions::INVOICE_CREATE)
      end

      def create? = new?

      def edit?
        index?
      end

      def update? = edit?
    end
  end
end
