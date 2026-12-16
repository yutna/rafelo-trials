# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesGateway < Rafelo::Core::Gateway
      upstream :api
      token :viewer

      Record = Data.define(:id, :number, :customer_name, :status, :total_minor, :currency, :issued_on)
      Page = Data.define(:items, :total)

      def list(query:)
        params = { page: query.page, per_page: query.per_page }
        if query.sort
          params[:sort] = query.sort
          params[:direction] = query.direction
        end
        payload = parse(client.get("invoices", params: params).body)
        items = Array(payload["items"] || payload.dig("data", "items")).map { |row| record(row) }
        total = payload.dig("pagination", "total") || payload.dig("meta", "total") || payload["total"] || items.length
        Page.new(items: items, total: total.to_i)
      end

      private

      def parse(body)
        JSON.parse(body.to_s)
      rescue JSON::ParserError, TypeError
        raise Rafelo::Core::ApplicationError.new("unexpected", "Upstream returned malformed JSON")
      end

      def record(row)
        customer = row.fetch("customer")
        Record.new(
          id: row.fetch("id").to_s,
          number: row.fetch("number"),
          customer_name: customer.fetch("name"),
          status: row.fetch("status"),
          total_minor: row.fetch("total_minor"),
          currency: row.fetch("currency"),
          issued_on: row.fetch("issued_on")
        )
      end
    end
  end
end
