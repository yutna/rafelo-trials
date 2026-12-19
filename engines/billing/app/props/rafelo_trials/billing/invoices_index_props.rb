# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesIndexProps < Rafelo::Core::PageProps
      policy_class RafeloTrials::Billing::InvoicePolicy
      capability RafeloTrials::Billing::Permissions::INVOICE_CREATE, :create?
      capability RafeloTrials::Billing::Permissions::INVOICE_DELETE, :destroy?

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
          meta: { formToken: Rafelo::Core::FormToken.issue(session_id: context.session_id) },
          query: @query.to_h,
          pagination: {
            kind: "offset",
            page: @query.page,
            perPage: @query.per_page,
            total: @total,
            pageCount: @total.zero? ? 0 : (@total.to_f / @query.per_page).ceil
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
          customerName: invoice.customer_name,
          customerEmail: invoice.customer_email,
          status: invoice.status,
          total: Rafelo::Core::Money.wire(invoice.total_minor, invoice.currency),
          issuedOn: invoice.issued_on,
          deleteHref: context.urls.route(:billing, :invoice, id: invoice.id, **list_params)
        }
      end

      def list_params
        query_params = {
          page: @query.page,
          per_page: @query.per_page,
          sort: @query.sort,
          direction: @query.direction
        }
        @query.filters.each { |key, value| query_params[key.to_sym] = value }
        query_params
      end
    end
  end
end
