# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicePolicy < Rafelo::Core::BasePolicy
      def index? = permissions.allows?(RafeloTrials::Billing::Permissions::INVOICE_READ)
      def show? = index?
      def new? = permissions.allows?(RafeloTrials::Billing::Permissions::INVOICE_CREATE)
      def create? = new?
      def edit? = index?
      def update? = edit?
    end
  end
end
