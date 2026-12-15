# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesController < Rafelo::Core::BaseController
      layout "application"

      def index
        authorize :invoice, :index?, policy_class: RafeloTrials::Billing::InvoicePolicy
        query = Rafelo::Core::ListQuery.from(params, sort: [], filters: {})
        page = gateway(RafeloTrials::Billing::InvoicesGateway).list(
          page: query.page, per_page: query.per_page
        )
        render_page "billing/invoices/index",
                    props: RafeloTrials::Billing::InvoicesIndexProps.new(
                      context: page_context, items: page.items, total: page.total, query: query
                    )
      end
    end
  end
end
