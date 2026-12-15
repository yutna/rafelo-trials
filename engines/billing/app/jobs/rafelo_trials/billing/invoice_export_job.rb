# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoiceExportJob < Rafelo::Core::ExportJob
      queue_as :default

      def perform(session_id, export_id, status = nil)
        with_viewer_session(session_id) do
          export = Rafelo::Core::Export.readable_format.find(export_id)
          invoices = fetch_invoices(status.presence)
          attach!(
            export,
            io: StringIO.new(InvoicesPdf.render(invoices)),
            filename: export.filename,
            content_type: "application/pdf"
          )
        end
      end

      private

      def fetch_invoices(status)
        query = Rafelo::Core::ListQuery.from(
          { per_page: "100", status: status },
          sort: %w[number],
          filters: { "status" => %w[draft issued paid void] }
        )
        gateway = InvoicesGateway.new(
          token_provider: job_token_provider,
          budget: job_budget,
          request_id: rafelo_request_id,
          trace_id: rafelo_trace_id,
          trace_sampled: rafelo_trace_sampled,
          session: job_session
        )
        invoices = []
        page = 1
        loop do
          result = gateway.list(query.with(page: page))
          invoices.concat(result.items)
          break if result.items.empty? || invoices.length >= result.total

          page += 1
        end
        invoices
      end
    end
  end
end
