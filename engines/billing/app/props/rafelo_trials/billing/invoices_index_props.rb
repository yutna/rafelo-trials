# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesIndexProps < Rafelo::Core::PageProps
      policy_class RafeloTrials::Billing::InvoicePolicy
      capability RafeloTrials::Billing::Permissions::INVOICE_CREATE, :create?

      def initialize(context:, items:, total:, query:)
        super(context: context)
        @items = Array(items).map { |invoice| row(invoice) }
        @total = total.to_i
        @query = query
      end

      def envelope
        {
          data: {
            items: @items,
            index_href: context.urls.route(:billing, :invoices),
            new_href: context.urls.route(:billing, :new_invoice)
          },
          meta: {},
          query: {},
          pagination: {
            kind: "offset",
            page: @query.page,
            per_page: @query.per_page,
            total: @total,
            page_count: @total.zero? ? 0 : (@total.to_f / @query.per_page).ceil
          },
          can: capabilities(RafeloTrials::Billing::Permissions::INVOICE_CREATE)
        }
      end

      private

      def row(invoice)
        {
          id: invoice.id,
          number: invoice.number,
          customer_name: invoice.customer_name,
          status: invoice.status,
          total: Rafelo::Core::Money.wire(invoice.total_minor, invoice.currency),
          issued_on: invoice.issued_on
        }
      end
    end
  end
end
