require "rails_helper"

RSpec.describe RafeloTrials::Billing::InvoicesGateway do
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }

  def gateway
    described_class.new(
      token_provider: Struct.new(:token, :service?).new("access", false),
      budget: Rafelo::Core::CallBudget.new(api: 3),
      request_id: "request-1",
      trace_id: "trace-1"
    )
  end

  it "maps the flat customer email beside the customer name" do
    body = Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json").read
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including({}))
      .to_return(status: 200, body: body,
                 headers: { "Content-Type" => "application/json" })

    page = gateway.list(Rafelo::Core::ListQuery.from({}, sort: []))

    expect(page.items.first).to have_attributes(
      id: "inv_1",
      number: "INV-1",
      customer_name: "Ada",
      customer_email: "customer.1@example.test"
    )
  end
end
