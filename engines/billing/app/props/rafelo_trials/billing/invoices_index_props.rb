# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesIndexProps < Rafelo::Core::PageProps
      policy_class RafeloTrials::Billing::InvoicePolicy
      capability RafeloTrials::Billing::Permissions::INVOICE_CREATE, :create?

      def initialize(context:, items:, total:, query:)
        super(context: context)
        @items = items
        @total = total.to_i
        @query = query
      end

      def envelope
        {
          data: {
            items: @items.map { |invoice| row(invoice) },
            indexHref: context.urls.route(:billing, :invoices),
            newHref: context.urls.route(:billing, :new_invoice)
          },
          meta: {},
          query: @query.to_h,
          pagination: {
            kind: "offset",
            page: @query.page,
            perPage: @query.per_page,
            total: @total,
            pageCount: @total.zero? ? 0 : (@total.to_f / @query.per_page).ceil
          },
          can: capabilities(RafeloTrials::Billing::Permissions::INVOICE_CREATE)
        }
      end

      private

      def row(invoice)
        {
          id: invoice.id.to_s,
          number: invoice.number,
          customerName: invoice.customer_name,
          customerEmail: invoice.customer_email,
          status: invoice.status,
          total: Rafelo::Core::Money.wire(invoice.total_minor, invoice.currency),
          issuedOn: invoice.issued_on
        }
      end
    end
  end
end
