# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesIndexProps < Rafelo::Core::PageProps
      policy_class RafeloTrials::Billing::InvoicePolicy
      capability RafeloTrials::Billing::Permissions::INVOICE_CREATE, :create?
      capability RafeloTrials::Billing::Permissions::INVOICE_DELETE, :destroy?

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
            indexHref: context.urls.route(:billing, :invoices),
            newInvoiceHref: context.urls.route(:billing, :new_invoice)
          },
          meta: { formToken: Rafelo::Core::FormToken.issue(session_id: @context.session_id) },
          query: {},
          pagination: {
            kind: "offset",
            page: @query.page,
            perPage: @query.per_page,
            total: @total,
            pageCount: page_count
          },
          can: capabilities(
            RafeloTrials::Billing::Permissions::INVOICE_CREATE,
            RafeloTrials::Billing::Permissions::INVOICE_DELETE
          )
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
          issued_on: invoice.issued_on,
          delete_href: context.urls.route(:billing, :invoice, id: invoice.id)
        }
      end

      def page_count
        @total.zero? ? 0 : (@total.to_f / @query.per_page).ceil
      end
    end
  end
end
