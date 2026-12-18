# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesIndexProps < Rafelo::Core::PageProps
      def initialize(context:, page:, query:)
        super(context: context)
        @page = page
        @query = query
      end

      def envelope
        {
          data: {
            items: @page.items.map { |invoice| row(invoice) },
            index_href: context.urls.route(:billing, :invoices)
          },
          meta: {},
          query: @query.to_h,
          pagination: {
            kind: "offset",
            page: @query.page,
            per_page: @query.per_page,
            total: @page.total,
            page_count: @page.total.zero? ? 0 : (@page.total.to_f / @query.per_page).ceil
          },
          can: {}
        }
      end

      private

      def row(invoice)
        {
          id: invoice.id,
          number: invoice.number,
          customer_name: invoice.customer_name,
          customer_email: invoice.customer_email,
          status: invoice.status,
          total: Rafelo::Core::Money.wire(invoice.total_minor, invoice.currency),
          issued_on: invoice.issued_on
        }
      end
    end
  end
end
