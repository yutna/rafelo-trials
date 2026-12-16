# frozen_string_literal: true

require_relative "rails_helper"

RSpec.describe RafeloTrials::Billing::InvoicesGateway do
  def gateway
    described_class.new(
      token_provider: Struct.new(:token, :service?).new("access", false),
      budget: Rafelo::Core::CallBudget.new(api: 1),
      request_id: "request-1",
      trace_id: "trace-1"
    )
  end

  it "maps the flat customer_email beside the customer name" do
    stub_request(:get, "http://localhost:4000/invoices")
      .with(query: hash_including("page" => "1"))
      .to_return(
        status: 200,
        body: {
          items: [
            {
              id: "inv-1",
              number: "INV-1000",
              customer: { id: "customer-1", name: "Ada" },
              customer_email: "ada@example.test",
              status: "draft",
              total_minor: 10_000,
              currency: "THB",
              issued_on: "2026-01-01"
            }
          ],
          pagination: { total: 1 }
        }.to_json,
        headers: { "Content-Type" => "application/json" }
      )

    page = gateway.list(Rafelo::Core::ListQuery.from({}, sort: %w[number issued_on], filters: {}))

    expect(page.items.first.customer_name).to eq("Ada")
    expect(page.items.first.customer_email).to eq("ada@example.test")
  end
end
