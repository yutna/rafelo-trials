require_relative "rails_helper"

RSpec.describe RafeloTrials::Billing::InvoiceExportJob do
  it "exports every page as a PDF with the title and total" do
    viewer = Struct.new(:id, :name).new(7, "Ada")
    session, = Rafelo::Core::Session.start(
      viewer: viewer, access_token: "access", refresh_token: "refresh",
      access_expires_at: 5.minutes.from_now
    )
    export = Rafelo::Core::Export.build_for(viewer: viewer, filename: "invoices.pdf")
    page_one = {
      items: [
        {
          id: "1", number: "INV-1000", status: "paid", total_minor: 100_000,
          currency: "THB", issued_on: "2026-01-01"
        },
        {
          id: "2", number: "INV-1001", status: "issued", total_minor: 50_000,
          currency: "THB", issued_on: "2026-01-02"
        }
      ],
      pagination: { total: 3 }
    }
    page_two = {
      items: [
        {
          id: "3", number: "INV-1002", status: "draft", total_minor: 25_000,
          currency: "THB", issued_on: "2026-01-03"
        }
      ],
      pagination: { total: 3 }
    }
    stub_request(:get, "http://localhost:4000/invoices")
      .with(query: hash_including("page" => "1"))
      .to_return(status: 200, body: page_one.to_json, headers: { "Content-Type" => "application/json" })
    stub_request(:get, "http://localhost:4000/invoices")
      .with(query: hash_including("page" => "2"))
      .to_return(status: 200, body: page_two.to_json, headers: { "Content-Type" => "application/json" })

    # BE-19 requires the token provider to re-read the session row before every
    # upstream call, so this two-page export repeats that read by design. The
    # job is scanned on its own and may repeat no other query.
    queries = Prosopite.n_plus_one_queries do
      described_class.perform_now(session.id, export.id)
    end
    expect(queries.flat_map { |notification| notification[:queries] })
      .to all(include('FROM "core_sessions"'))

    export.reload
    expect(export.status).to eq("ready")
    expect(export.file).to be_attached
    expect(export.file.content_type).to eq("application/pdf")
    pdf = export.file.download
    expect(pdf).to start_with("%PDF-1.4")
    expect(pdf).to include("Invoices")
    expect(pdf).to include("INV-1000")
    expect(pdf).to include("INV-1002")
    expect(pdf).to include("Total: 1,750.00 THB")
  end
end
