# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesGateway < Rafelo::Core::Gateway
      upstream :api
      token :viewer

      def list(page:, per_page:)
        payload = parse(
          client.get("invoices", params: { page: page, per_page: per_page }).body
        )
        rows = payload["data"]
        rows = payload["items"] unless rows.is_a?(Array)
        items = Array(rows).map { |row| invoice(row) }
        total = payload.dig("pagination", "total") || payload.dig("meta", "total") || payload["total"] || items.length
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

      def delete(id:, idempotency_key:)
        client.delete("invoices/#{ERB::Util.url_encode(id.to_s)}", idempotency_key: idempotency_key)
        InvoiceDeletion.new(id: id.to_s)
      end

      private

      def parse(body)
        JSON.parse(body.to_s)
      rescue JSON::ParserError, TypeError
        raise Rafelo::Core::ApplicationError.new("unexpected", "Upstream returned malformed JSON")
      end

      def invoice(row)
        Invoice.new(
          id: row.fetch("id").to_s,
          number: row.fetch("number").to_s,
          customer_name: customer_name(row),
          customer_email: row.fetch("customer_email").to_s,
          status: row.fetch("status").to_s,
          total_minor: row.fetch("total_minor"),
          currency: row.fetch("currency").to_s,
          issued_on: row.fetch("issued_on").to_s
        )
      end

      def customer_name(row)
        customer = row["customer"]
        return customer.fetch("name").to_s if customer.is_a?(Hash)

        row.fetch("customer_name").to_s
      end
    end
  end
end
