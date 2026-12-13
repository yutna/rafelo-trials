# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesController < Rafelo::Core::BaseController
      layout "application"

      throttle to: 30, within: 1.minute, only: %i[destroy], name: "billing/write"

      def index
        authorize :invoice, :index?, policy_class: InvoicePolicy
        query = Rafelo::Core::ListQuery.from(params, sort: [], filters: {})
        page = gateway(InvoicesGateway).list(page: query.page, per_page: query.per_page)
        render_page "billing/invoices/index",
                    props: InvoicesIndexProps.new(
                      context: page_context, items: page.items, total: page.total, query: query
                    )
      end

      def destroy
        authorize :invoice, :delete?, policy_class: InvoicePolicy
        back = page_context.urls.route(:billing, :invoices)
        Rafelo::Core::IdempotencyClaim.call(
          self, token: params[:token], payload: { id: params[:id].to_s }, back: back,
          session_id: Rafelo::Core::Current.session&.id,
          viewer_id: Rafelo::Core::Current.viewer&.id
        ) do |idempotency_key|
          gateway(InvoicesGateway).destroy(id: params[:id], idempotency_key: idempotency_key)
          redirect_after_write(back, notice: t("billing.invoices.deleted"))
        end
      end
    end
  end
end
