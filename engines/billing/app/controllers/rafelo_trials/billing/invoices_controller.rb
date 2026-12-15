# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesController < Rafelo::Core::BaseController
      layout "application"

      throttle to: 30, within: 1.minute, only: :export, name: "billing/write"

      def index
        authorize :invoice, :index?, policy_class: InvoicePolicy
        query = Rafelo::Core::ListQuery.from(
          params,
          sort: %w[number issued_on total],
          filters: { "status" => %w[draft issued paid void] }
        )
        page = gateway(InvoicesGateway).list(query)
        render_page "billing/invoices/index",
                    props: InvoicesIndexProps.new(
                      context: page_context, page: page, query: query, exports: recent_exports
                    )
      end

      def export
        authorize :invoice, :export?, policy_class: InvoicePolicy
        back = page_context.urls.route(:billing, :invoices)
        Rafelo::Core::IdempotencyClaim.call(
          self, token: params[:token], payload: { status: params[:status].presence }, back: back,
          session_id: Rafelo::Core::Current.session&.id,
          viewer_id: Rafelo::Core::Current.viewer&.id
        ) do
          export = Rafelo::Core::Export.build_for(
            viewer: Rafelo::Core::Current.viewer,
            filename: "invoices.pdf"
          )
          InvoiceExportJob.perform_later(
            Rafelo::Core::Current.session.id, export.id, params[:status].presence
          )
          redirect_after_write(back, notice: t("billing.invoices.export_queued"))
        end
      end

      private

      def recent_exports
        viewer_id = Rafelo::Core::Current.viewer&.id.to_s
        return [] if viewer_id.empty?

        Rafelo::Core::Export.readable_format
          .where(viewer_id: viewer_id)
          .where("expires_at > ?", Time.current)
          .joins(:file_attachment)
          .order(created_at: :desc)
          .limit(3)
      end
    end
  end
end
