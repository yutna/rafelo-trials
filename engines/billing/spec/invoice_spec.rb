require_relative "rails_helper"

RSpec.describe RafeloTrials::Billing::InvoiceForm do
  it "accepts the three form statuses and rejects shape errors" do
    %w[open paid cancelled].each do |status|
      expect(described_class.new(customer_name: "Ada", status: status, total: "1250.00")).to be_valid
    end
    expect(described_class.new(customer_name: "", status: "open", total: "10")).not_to be_valid
    expect(described_class.new(customer_name: "Ada", status: "draft", total: "10")).not_to be_valid
    expect(described_class.new(customer_name: "Ada", status: "open", total: "abc")).not_to be_valid
    expect(described_class.new(customer_name: "Ada", status: "open", total: "12.345")).not_to be_valid
    expect(described_class.new(customer_name: "a" * 81, status: "open", total: "10")).not_to be_valid
  end

  it "converts a major-unit total to minor units and drops the token from the payload" do
    form = described_class.new(customer_name: "  Ada  ", status: "open", total: "1250.50", token: "token")

    expect(form).to be_valid
    expect(form.payload).to eq(customer_name: "Ada", status: "open", total_minor: 125_050)
  end
end

RSpec.describe RafeloTrials::Billing::InvoiceDeleteForm do
  it "accepts an id and drops the token from the payload" do
    form = described_class.new(id: "inv_1", token: "token")

    expect(form).to be_valid
    expect(form.payload).to eq(id: "inv_1")
    expect(described_class.new(id: "", token: "token")).not_to be_valid
  end
end

RSpec.describe RafeloTrials::Billing::InvoicePolicy do
  let(:viewer) { Struct.new(:id, :name).new(7, "Ada") }

  it "requires the invoice create grant for new and create" do
    read_only = described_class.new(
      viewer, permissions: Rafelo::Core::PermissionSet.new([ "billing:invoice:read" ])
    )
    expect(read_only.index?).to be(true)
    expect(read_only.new?).to be(false)
    expect(read_only.create?).to be(false)

    creator = described_class.new(
      viewer, permissions: Rafelo::Core::PermissionSet.new([ "billing:invoice:create" ])
    )
    expect(creator.new?).to be(true)
    expect(creator.create?).to be(true)
  end

  it "requires the invoice delete grant for destroy" do
    read_only = described_class.new(
      viewer, permissions: Rafelo::Core::PermissionSet.new([ "billing:invoice:read" ])
    )
    expect(read_only.destroy?).to be(false)

    creator = described_class.new(
      viewer, permissions: Rafelo::Core::PermissionSet.new([ "billing:invoice:create" ])
    )
    expect(creator.destroy?).to be(false)

    deleter = described_class.new(
      viewer, permissions: Rafelo::Core::PermissionSet.new([ "billing:invoice:delete" ])
    )
    expect(deleter.destroy?).to be(true)
  end
end

RSpec.describe RafeloTrials::Billing::InvoicesGateway do
  def gateway
    described_class.new(
      token_provider: Struct.new(:token, :service?).new("access", false),
      budget: Rafelo::Core::CallBudget.new(api: 3),
      request_id: "request-1",
      trace_id: "trace-1"
    )
  end

  it "creates through the upstream and maps the returned invoice" do
    stub_request(:post, "http://localhost:4000/invoices")
      .to_return(
        status: 201,
        body: Rails.root.join("engines/billing/spec/fixtures/upstream/invoices/create.json").read,
        headers: { "Content-Type" => "application/json" }
      )

    invoice = gateway.create(
      payload: { customer_name: "Ada", status: "open", total_minor: 125_000 },
      idempotency_key: "key-1"
    )

    expect(invoice).to have_attributes(
      id: "invoice-201", number: "INV-1201", customer_name: "Ada",
      customer_email: "customer.7@example.test",
      status: "open", total_minor: 125_000, currency: "THB"
    )
  end

  it "deletes through the upstream and maps the returned invoice" do
    stub_request(:delete, "http://localhost:4000/invoices/inv_1")
      .to_return(
        status: 200,
        body: Rails.root.join("engines/billing/spec/fixtures/upstream/invoices/delete.json").read,
        headers: { "Content-Type" => "application/json" }
      )

    invoice = gateway.delete(id: "inv_1", idempotency_key: "key-1")

    expect(invoice).to have_attributes(
      id: "inv_1", number: "INV-1000", customer_name: "Ada Lovelace",
      customer_email: "customer.1@example.test",
      status: "draft", total_minor: 125_000, currency: "THB"
    )
  end

  it "returns nil when the upstream deletes with an empty 204 response" do
    stub_request(:delete, "http://localhost:4000/invoices/inv_1")
      .to_return(status: 204, body: "")

    expect(gateway.delete(id: "inv_1", idempotency_key: "key-1")).to be_nil
  end

  it "maps malformed JSON to the unexpected catalog error" do
    stub_request(:get, "http://localhost:4000/invoices")
      .with(query: hash_including({}))
      .to_return(status: 200, body: "not-json")

    expect { gateway.list(Rafelo::Core::ListQuery.from({}, sort: [], filters: {})) }
      .to raise_error(Rafelo::Core::ApplicationError) { |error| expect(error.code).to eq("unexpected") }

    stub_request(:delete, "http://localhost:4000/invoices/inv_1")
      .to_return(status: 200, body: "not-json")

    expect { gateway.delete(id: "inv_1", idempotency_key: "key-1") }
      .to raise_error(Rafelo::Core::ApplicationError) { |error| expect(error.code).to eq("unexpected") }
  end
end
