# frozen_string_literal: true

module RafeloTrials::Billing
  class InvoicesGateway < Rafelo::Core::Gateway
    upstream :api
    token :viewer

    Invoice = Data.define(:id, :number, :customer_name, :customer_email, :status, :total_minor, :currency, :issued_on)
    Page = Data.define(:items, :total)

    def list(query)
      payload = parse(
        client.get(
          "invoices",
          params: {
            page: query.page,
            per_page: query.per_page,
            sort: query.sort,
            direction: query.sort ? query.direction : nil
          }.compact
        ).body
      )
      items = Array(payload["items"] || payload.dig("data", "items")).map { |row| invoice(row) }
      Page.new(items: items, total: payload.dig("pagination", "total").to_i)
    end

    def create(payload:, idempotency_key:)
      client.post(
        "invoices",
        body: payload.to_json,
        headers: { "Content-Type" => "application/json" },
        idempotency_key: idempotency_key
      )
    end

    def delete(id:, idempotency_key:)
      client.delete("invoices/#{ERB::Util.url_encode(id)}", idempotency_key: idempotency_key)
    end

    private

    def parse(body)
      JSON.parse(body.to_s)
    rescue JSON::ParserError, TypeError
      raise Rafelo::Core::ApplicationError.new("unexpected", "Upstream returned malformed JSON")
    end

    def invoice(row)
      customer_name = row.dig("customer", "name") || row["customer_name"]
      Invoice.new(
        id: row.fetch("id").to_s,
        number: row.fetch("number").to_s,
        customer_name: customer_name.to_s,
        customer_email: row.fetch("customer_email").to_s,
        status: row.fetch("status").to_s,
        total_minor: row.fetch("total_minor"),
        currency: row.fetch("currency"),
        issued_on: row.fetch("issued_on")
      )
    end
  end
end
