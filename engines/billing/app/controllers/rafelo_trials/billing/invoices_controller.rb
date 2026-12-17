# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesController < Rafelo::Core::BaseController
      layout "application"

      throttle to: 30, within: 1.minute, only: :destroy, name: "billing/write"

      def index
        authorize :invoice, :index?, policy_class: InvoicePolicy

        query = list_query
        page = gateway(InvoicesGateway).list(query)

        render_page "billing/invoices/index",
                    props: InvoicesIndexProps.new(context: page_context, page: page, query: query)
      end

      def destroy
        authorize :invoice, :destroy?, policy_class: InvoicePolicy
        back = index_back_path
        Rafelo::Core::IdempotencyClaim.call(
          self,
          token: params[:token],
          payload: { id: params[:id].to_s },
          back: back,
          session_id: Rafelo::Core::Current.session&.id,
          viewer_id: Rafelo::Core::Current.viewer&.id
        ) do |idempotency_key|
          gateway(InvoicesGateway).destroy(id: params[:id].to_s, idempotency_key: idempotency_key)
          request.env["rafelo.audit.upstream_id"] = params[:id].to_s
          redirect_after_write(back, notice: t("billing.invoices.deleted"))
        end
      rescue Rafelo::Core::ValidationFailed
        redirect_after_write(back, errors: { "base" => I18n.t("core.errors.fields.invalid") })
      rescue Rafelo::Core::ApplicationError => error
        raise unless error.code == "resource.conflict"

        redirect_after_write(back, errors: { "base" => I18n.t("core.errors.fields.conflict") })
      end

      private

      def list_query
        Rafelo::Core::ListQuery.from(
          params,
          sort: %w[issued_on total],
          filters: { "status" => %w[draft issued paid void] }
        )
      end

      def index_back_path
        query = list_query
        defaults = Rafelo::Core::ListQuery.from({}, sort: [])
        list_params = {
          page: query.page == defaults.page ? nil : query.page,
          per_page: query.per_page == defaults.per_page ? nil : query.per_page,
          sort: query.sort,
          direction: query.direction == defaults.direction ? nil : query.direction,
          status: query.filters["status"]
        }.compact
        page_context.urls.route(:billing, :invoices, **list_params)
      end
    end
  end
end
