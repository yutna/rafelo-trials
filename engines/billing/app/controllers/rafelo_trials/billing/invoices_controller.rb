# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesController < Rafelo::Core::BaseController
      layout "application"
      throttle to: 30, within: 1.minute, only: %i[create destroy], name: "billing/write"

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

      def new
        authorize :invoice, :new?, policy_class: RafeloTrials::Billing::InvoicePolicy
        render_page "billing/invoices/new", props: RafeloTrials::Billing::InvoicesNewProps.new(context: page_context)
      end

      def create
        authorize :invoice, :create?, policy_class: RafeloTrials::Billing::InvoicePolicy
        form = RafeloTrials::Billing::InvoiceForm.new(params.permit(:customer_name, :status, :total, :token))
        back = page_context.urls.route(:billing, :new_invoice)
        return redirect_after_write(back, errors: form.error_messages) if form.invalid?

        Rafelo::Core::IdempotencyClaim.call(
          self,
          token: form.token,
          payload: form.payload,
          back: back,
          session_id: Rafelo::Core::Current.session&.id,
          viewer_id: Rafelo::Core::Current.viewer&.id
        ) do |idempotency_key|
          invoice = gateway(RafeloTrials::Billing::InvoicesGateway).create(
            payload: form.payload, idempotency_key: idempotency_key
          )
          request.env["rafelo.audit.upstream_id"] = invoice.id.to_s
          redirect_after_write(
            page_context.urls.route(:billing, :invoices),
            notice: t("billing.invoices.created", number: invoice.number)
          )
        end
      rescue Rafelo::Core::ValidationFailed => error
        redirect_after_write(back, errors: form.translate(error.field_codes))
      rescue Rafelo::Core::ApplicationError => error
        raise unless error.code == "resource.conflict"

        redirect_after_write(back, errors: { "base" => I18n.t("core.errors.fields.conflict") })
      end

      def destroy
        authorize :invoice, :destroy?, policy_class: RafeloTrials::Billing::InvoicePolicy
        back = page_context.urls.route(:billing, :invoices)
        Rafelo::Core::IdempotencyClaim.call(
          self, token: params[:token], payload: { id: params[:id].to_s }, back: back,
          session_id: Rafelo::Core::Current.session&.id, viewer_id: Rafelo::Core::Current.viewer&.id
        ) do |idempotency_key|
          deletion = gateway(RafeloTrials::Billing::InvoicesGateway).delete(
            id: params[:id], idempotency_key: idempotency_key
          )
          request.env["rafelo.audit.upstream_id"] = deletion.id
          redirect_after_write(back, notice: t("billing.invoices.deleted"))
        end
      rescue Rafelo::Core::ApplicationError => error
        raise unless error.code == "resource.conflict"

        redirect_after_write(back, errors: { "base" => I18n.t("billing.invoices.delete_conflict") })
      end
    end
  end
end
