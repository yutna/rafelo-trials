# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesGateway < Rafelo::Core::Gateway
      upstream :api
      token :viewer

      def list(page:, per_page:)
        payload = parse(client.get("invoices", params: { page: page, per_page: per_page }).body)
        items = Array(payload["items"]).map { |row| invoice(row) }
        total = payload.dig("pagination", "total") || payload["total"] || items.length
        InvoicesPage.new(items: items, total: total.to_i)
      end

      def create(payload:, idempotency_key:)
        response = client.post(
          "invoices",
          body: payload.to_json,
          headers: { "Content-Type" => "application/json" },
          idempotency_key: idempotency_key
        )
        invoice(parse(response.body).fetch("data"))
      end

      # Upstream contract: DELETE /invoices/:id answers 204 with an empty body.
      def destroy(id:, idempotency_key:)
        client.delete("invoices/#{ERB::Util.url_encode(id)}", idempotency_key: idempotency_key)
      end

      private

      def invoice(row)
        customer = row.fetch("customer", {})
        Invoice.new(
          id: row.fetch("id").to_s,
          number: row.fetch("number"),
          customer_name: customer.fetch("name"),
          customer_email: row.fetch("customer_email"),
          status: row.fetch("status"),
          total_minor: row.fetch("total_minor"),
          currency: row.fetch("currency"),
          issued_on: row.fetch("issued_on")
        )
      end

      def parse(body)
        JSON.parse(body.to_s)
      rescue JSON::ParserError, TypeError
        raise Rafelo::Core::ApplicationError.new("unexpected", "Upstream returned malformed JSON")
      end
    end
  end
end
