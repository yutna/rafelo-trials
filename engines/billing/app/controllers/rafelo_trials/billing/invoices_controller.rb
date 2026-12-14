# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesController < Rafelo::Core::BaseController
      layout "application"

      def index
        authorize :invoice, :index?, policy_class: RafeloTrials::Billing::InvoicePolicy
        query = Rafelo::Core::ListQuery.from(
          params,
          sort: %w[number issued_on total],
          filters: { "status" => %w[draft issued paid void] }
        )
        page = gateway(RafeloTrials::Billing::InvoicesGateway).list(query)
        render_page "billing/invoices/index",
                    props: RafeloTrials::Billing::InvoicesIndexProps.new(
                      context: page_context, page: page, query: query
                    )
      end
    end
  end
end
