# frozen_string_literal: true

module RafeloTrials::Billing
  class InvoicesController < Rafelo::Core::BaseController
    layout "application"

    throttle to: 30, within: 1.minute, only: :destroy, name: "billing/invoices/destroy"

    def index
      authorize :invoice, :index?, policy_class: RafeloTrials::Billing::InvoicePolicy
      query = list_query
      page = gateway(RafeloTrials::Billing::InvoicesGateway).list(
        page: query.page, per_page: query.per_page
      )
      render_page "billing/invoices/index", props: RafeloTrials::Billing::InvoicesIndexProps.new(
        context: page_context, items: page.items, total: page.total, query: query
      )
    end

    def destroy
      authorize :invoice, :destroy?, policy_class: RafeloTrials::Billing::InvoicePolicy
      back = page_context.urls.route(:billing, :invoices, **list_params)
      Rafelo::Core::IdempotencyClaim.call(
        self,
        token: params[:token],
        payload: { "id" => params[:id].to_s },
        back: back,
        session_id: Rafelo::Core::Current.session&.id,
        viewer_id: Rafelo::Core::Current.viewer&.id
      ) do |idempotency_key|
        gateway(RafeloTrials::Billing::InvoicesGateway).delete(
          id: params[:id].to_s, idempotency_key: idempotency_key
        )
        request.env["rafelo.audit.upstream_id"] = params[:id].to_s
        redirect_after_write(back, notice: t("billing.invoices.deleted"))
      end
    rescue Rafelo::Core::ValidationFailed
      redirect_after_write(back, errors: { "base" => I18n.t("billing.invoices.delete_invalid") })
    rescue Rafelo::Core::ApplicationError => error
      raise unless error.code == "resource.conflict"

      redirect_after_write(back, errors: { "base" => I18n.t("billing.invoices.delete_conflict") })
    end

    private

    def list_query
      Rafelo::Core::ListQuery.from(
        params, sort: %w[number customer status total issued_on], filters: {}
      )
    end

    def list_params
      query = list_query
      query_params = {
        page: query.page,
        per_page: query.per_page,
        sort: query.sort,
        direction: query.direction
      }
      query.filters.each { |key, value| query_params[key.to_sym] = value }
      query_params
    end
  end
end
