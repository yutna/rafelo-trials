# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesIndexProps < Rafelo::Core::PageProps
      policy_class RafeloTrials::Billing::InvoicePolicy
      capability RafeloTrials::Billing::Permissions::INVOICE_CREATE, :create?
      capability RafeloTrials::Billing::Permissions::INVOICE_DELETE, :destroy?

      def initialize(context:, items:, total:, query:)
        super(context: context)
        @total = total.to_i
        @query = query
        @items = Array(items).map do |invoice|
          {
            "id" => invoice.id.to_s,
            "number" => invoice.number.to_s,
            "customer_name" => invoice.customer_name.to_s,
            "customer_email" => invoice.customer_email.to_s,
            "status" => invoice.status.to_s,
            "total" => Rafelo::Core::Money.wire(invoice.total_minor, invoice.currency),
            "issued_on" => invoice.issued_on.to_s,
            "delete_href" => delete_href(invoice)
          }
        end
      end

      def envelope
        {
          data: {
            items: @items,
            indexHref: context.urls.route(:billing, :invoices),
            newHref: context.urls.route(:billing, :new_invoice)
          },
          meta: { form_token: Rafelo::Core::FormToken.issue(session_id: context.session_id) },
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

      def delete_href(invoice)
        options = { id: invoice.id.to_s }
        options[:page] = @query.page if @query.page > 1
        options[:per_page] = @query.per_page if @query.per_page != Rafelo::Core::ListQuery.default_per_page
        context.urls.route(:billing, :invoice, **options)
      end
    end
  end
end
