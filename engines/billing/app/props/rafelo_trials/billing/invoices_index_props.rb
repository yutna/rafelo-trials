# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesIndexProps < Rafelo::Core::PageProps
      policy_class RafeloTrials::Billing::InvoicePolicy
      capability RafeloTrials::Billing::Permissions::INVOICE_READ, :index?
      capability RafeloTrials::Billing::Permissions::INVOICE_CREATE, :create?
      capability RafeloTrials::Billing::Permissions::INVOICE_DELETE, :destroy?

      def initialize(context:, page:, query:)
        super(context: context)
        @page = page
        @query = query
      end

      def envelope
        {
          data: {
            items: @page.items.map { |invoice| row(invoice) },
            newHref: context.urls.route(:billing, :new_invoice),
            previousHref: previous_href,
            nextHref: next_href
          },
          meta: { formToken: Rafelo::Core::FormToken.issue(session_id: context.session_id) },
          query: @query.to_h,
          pagination: {
            kind: "offset",
            page: @query.page,
            perPage: @query.per_page,
            total: @page.total,
            pageCount: page_count
          },
          can: capabilities(
            RafeloTrials::Billing::Permissions::INVOICE_READ,
            RafeloTrials::Billing::Permissions::INVOICE_CREATE,
            RafeloTrials::Billing::Permissions::INVOICE_DELETE
          )
        }
      end

      private

      def row(invoice)
        {
          id: invoice.id,
          number: invoice.number,
          customerName: invoice.customer_name,
          customerEmail: invoice.customer_email,
          status: invoice.status,
          total: Rafelo::Core::Money.wire(invoice.total_minor, invoice.currency),
          issuedOn: invoice.issued_on,
          deleteHref: delete_href(invoice)
        }
      end

      def delete_href(invoice)
        options = { id: invoice.id }
        options[:page] = @query.page if @query.page > 1
        options[:per_page] = @query.per_page if @query.per_page != default_per_page
        context.urls.route(:billing, :invoice, **options)
      end

      def default_per_page
        @default_per_page ||= Rafelo::Core::ListQuery.from({}, sort: []).per_page
      end

      def previous_href
        return if @query.page <= 1

        page_href(@query.page - 1)
      end

      def next_href
        return if @query.page >= page_count

        page_href(@query.page + 1)
      end

      def page_href(page)
        context.urls.route(:billing, :invoices, page: page, per_page: @query.per_page)
      end

      def page_count
        [ (@page.total.to_f / @query.per_page).ceil, 1 ].max
      end
    end
  end
end
