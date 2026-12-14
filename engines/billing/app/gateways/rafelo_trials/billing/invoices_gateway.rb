# frozen_string_literal: true

module RafeloTrials
  module Billing
    class InvoicesGateway < Rafelo::Core::Gateway
      upstream :api
      token :viewer

      Invoice = Data.define(
        :id, :number, :customer_name, :customer_email, :status, :total_minor, :currency, :issued_on
      )
      InvoicesPage = Data.define(:items, :total)

      def list(query)
        payload = parse(
          client.get(
            "invoices",
            params: {
              page: query.page,
              per_page: query.per_page,
              status: query.filters["status"],
              sort: query.sort,
              direction: query.direction
            }.compact
          ).body
        )
        items = Array(payload.fetch("data")).map { |row| invoice(row) }
        InvoicesPage.new(items: items, total: payload.dig("pagination", "total").to_i)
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
        response = client.delete(
          "invoices/#{ERB::Util.url_encode(id)}",
          idempotency_key: idempotency_key
        )
        body = response.body.to_s.strip
        return if body.empty?

        data = parse(body)["data"]
        invoice(data) if data.is_a?(Hash)
      end

      private

      def parse(body)
        JSON.parse(body.to_s)
      rescue JSON::ParserError, TypeError
        raise Rafelo::Core::ApplicationError.new("unexpected", "Upstream returned malformed JSON")
      end

      def invoice(row)
        customer = row.fetch("customer")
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
    end
  end
end
