# frozen_string_literal: true

module RafeloTrials::Billing
  class InvoicesGateway < Rafelo::Core::Gateway
    upstream :api
    token :viewer

    Record = Data.define(:id, :name, :version)
    Page = Data.define(:items, :total)

def list(page:, per_page:)
  payload = parse(client.get("invoices", params: { page: page, per_page: per_page }).body)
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

def record(row, etag: nil)
  Record.new(id: row.fetch("id").to_s, name: row.fetch("name").to_s, version: (row["version"] || etag).to_s)
end
  end
end
