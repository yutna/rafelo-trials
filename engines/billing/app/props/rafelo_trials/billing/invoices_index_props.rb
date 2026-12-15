# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesIndexProps < Rafelo::Core::PageProps
      policy_class RafeloTrials::Billing::InvoicePolicy
      capability RafeloTrials::Billing::Permissions::INVOICE_CREATE, :create?

      def initialize(context:, page:, query:)
        super(context: context)
        @page = page
        @query = query
      end

      def envelope
        {
          data: {
            items: @page.items.map { |invoice| row(invoice) },
            index_href: context.urls.route(:billing, :invoices),
            new_invoice_href: context.urls.route(:billing, :new_invoice)
          },
          meta: {},
          query: {},
          pagination: {
            kind: "offset",
            page: @query.page,
            perPage: @query.per_page,
            total: @page.total,
            pageCount: page_count
          },
          can: capabilities(RafeloTrials::Billing::Permissions::INVOICE_CREATE)
        }
      end

      private

      def row(invoice)
        {
          id: invoice.id.to_s,
          number: invoice.number,
          customer_name: invoice.customer_name,
          customer_email: invoice.customer_email,
          status: invoice.status,
          total: Rafelo::Core::Money.wire(invoice.total_minor, invoice.currency),
          issued_on: invoice.issued_on
        }
      end

      def page_count
        [ (@page.total.to_f / @query.per_page).ceil, 0 ].max
      end
    end
  end
end
