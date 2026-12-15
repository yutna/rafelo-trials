# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesIndexProps < Rafelo::Core::PageProps
      policy_class RafeloTrials::Billing::InvoicePolicy
      capability RafeloTrials::Billing::Permissions::INVOICE_EXPORT, :export?

      def initialize(context:, page:, query:, exports:)
        super(context: context)
        @page = page
        @query = query
        @exports = exports
      end

      def envelope
        {
          data: {
            items: @page.items.map { |invoice| row(invoice) },
            indexHref: index_href,
            exportHref: context.urls.route(
              :billing, :export_invoices, status: @query.filters["status"]
            ),
            exports: @exports.map { |export| export_row(export) },
            filterHrefs: filter_hrefs
          },
          meta: { formToken: Rafelo::Core::FormToken.issue(session_id: @context.session_id) },
          query: @query.to_h,
          pagination: {
            kind: "offset",
            page: @query.page,
            perPage: @query.per_page,
            total: @page.total,
            pageCount: @page.total.zero? ? 0 : (@page.total.to_f / @query.per_page).ceil
          },
          can: capabilities(RafeloTrials::Billing::Permissions::INVOICE_EXPORT)
        }
      end

      private

      def row(invoice)
        {
          id: invoice.id,
          number: invoice.number,
          status: invoice.status,
          total: Rafelo::Core::Money.wire(invoice.total_minor, invoice.currency),
          issuedOn: invoice.issued_on.iso8601
        }
      end

      def export_row(export)
        {
          id: export.id.to_s,
          filename: export.filename,
          href: context.urls.route(:billing, :invoice_export, id: export.id)
        }
      end

      def filter_hrefs
        [ nil, "draft", "issued", "paid", "void" ].map do |status|
          {
            key: status || "all",
            label: status ? I18n.t("billing.invoices.statuses.#{status}") : I18n.t("billing.invoices.all"),
            href: context.urls.route(
              :billing, :invoices,
              status: status, per_page: @query.per_page, sort: @query.sort, direction: @query.direction
            ),
            current: @query.filters["status"] == status
          }
        end
      end

      def index_href
        context.urls.route(
          :billing, :invoices,
          status: @query.filters["status"], per_page: @query.per_page, sort: @query.sort,
          direction: @query.direction
        )
      end
    end
  end
end
