# frozen_string_literal: true

require_relative "rails_helper"

RSpec.describe RafeloTrials::Billing::InvoicesGateway do
  let(:token) { Struct.new(:token, :service?).new("secret", false) }
  let(:budget) { Rafelo::Core::CallBudget.new(api: 3) }
  let(:gateway) do
    described_class.new(token_provider: token, budget: budget, request_id: "r", trace_id: "t")
  end
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }

  it "maps the flat customer_email on each upstream item into the value object" do
    fixture = JSON.parse(
      Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json").read
    )
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: { page: "1", per_page: "2", direction: "asc" })
      .to_return(
        status: 200,
        body: { items: fixture.fetch("items").first(2), pagination: { total: 125 } }.to_json,
        headers: { "Content-Type" => "application/json" }
      )

    query = Rafelo::Core::ListQuery.from({ page: 1, per_page: 2 }, sort: %w[issued_on total])
    page = gateway.list(query)

    expect(page.items.first).to be_a(RafeloTrials::Billing::Invoice)
    expect(page.items.first.customer_email).to eq("customer.1@example.test")
    expect(page.total).to eq(125)
  end
end
