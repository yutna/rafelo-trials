# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesIndexProps < Rafelo::Core::PageProps
      def initialize(context:, items:, total:, query:)
        super(context: context)
        @items = Array(items).map do |invoice|
          {
            id: invoice.id.to_s,
            number: invoice.number.to_s,
            customerName: invoice.customer_name.to_s,
            customerEmail: invoice.customer_email.to_s,
            status: invoice.status.to_s,
            total: Rafelo::Core::Money.wire(invoice.total_minor, invoice.currency),
            issuedOn: invoice.issued_on.to_s
          }
        end
        @total = total.to_i
        @query = query
      end

      def envelope
        {
          data: {
            items: @items,
            indexHref: context.urls.route(:billing, :invoices)
          },
          meta: {},
          query: {},
          pagination: {
            kind: "offset",
            page: @query.page,
            perPage: @query.per_page,
            total: @total,
            pageCount: page_count
          },
          can: {}
        }
      end

      private

      def page_count
        return 0 if @total.zero?

        (@total.to_f / @query.per_page).ceil
      end
    end
  end
end
