require_relative "../rails_helper"

RSpec.describe "billing/invoices", type: :request do
  let(:grants) { %w[billing:invoice:read billing:invoice:export] }
  let(:headers) { auth_headers(grants: grants) }
  let(:upstream_base_url) { Rails.application.config.x.upstreams.fetch(:api).base_url }

  def stub_invoice_upstream(method, path, fixture, status: 200)
    stub_request(method, "#{upstream_base_url}#{path}")
      .with(query: hash_including({}))
      .to_return(
        status: status,
        body: Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices", fixture).read,
        headers: { "Content-Type" => "application/json" }
      )
  end

  def page_body
    JSON.parse(response.body[/<script[^>]*data-page="app"[^>]*>(.*?)<\/script>/m, 1])
  end

  it "renders the paginated invoice list through the full page contract" do
    stub_invoice_upstream(:get, "/invoices", "index.json")

    expect { get "/en/billing/invoices?per_page=#{Rafelo::Core::ListQuery.max_per_page}", headers: headers }
      .to within_budgets("billing/invoices/index")

    expect(response).to have_http_status(:ok)
    expect(response).to match_page_schema("billing/invoices/index")
    expect(response).to be_within_props_budget("billing/invoices/index")
    expect(response).to have_resolvable_hrefs("billing/invoices/index")
    expect(response).to match_policy_capabilities("billing/invoices/index")
    expect(page_body.dig("props", "pagination", "total")).to eq(100)
    expect(page_body.dig("props", "data", "items").first).to include(
      "number" => "INV-1000",
      "status" => "draft",
      "issuedOn" => "2026-01-01"
    )
    expect(page_body.dig("props", "nav").select { |entry| entry["current"] }.map { |entry| entry["key"] })
      .to eq([ "billing" ])
  end

  it "passes the status filter to the upstream and marks the filter current" do
    stub_request(:get, "#{upstream_base_url}/invoices")
      .with(query: hash_including("status" => "paid"))
      .to_return(
        status: 200,
        body: Rails.root.join("engines/billing/spec/fixtures/upstream/api/invoices/index.json").read,
        headers: { "Content-Type" => "application/json" }
      )

    get "/en/billing/invoices?status=paid", headers: headers

    expect(response).to have_http_status(:ok)
    current = page_body.dig("props", "data", "filterHrefs").find { |filter| filter["current"] }
    expect(current.fetch("key")).to eq("paid")
  end

  it "does not offer export to a read-only viewer" do
    stub_invoice_upstream(:get, "/invoices", "index.json")
    read_only = auth_headers(grants: [ "billing:invoice:read" ])

    get "/en/billing/invoices", headers: read_only

    expect(response).to have_http_status(:ok)
    expect(page_body.dig("props", "can", "invoice.export", "allowed")).to be(false)
  end

  it "enqueues the PDF export job once for the viewer" do
    ActiveJob::Base.queue_adapter.enqueued_jobs.clear
    stub_invoice_upstream(:get, "/invoices", "index.json")
    get "/en/billing/invoices", headers: headers
    token = page_body.dig("props", "meta", "formToken")

    post "/en/billing/invoices/export", params: { token: token }, headers: headers
    expect(response).to have_http_status(:see_other)
    post "/en/billing/invoices/export", params: { token: token }, headers: headers

    expect(response).to have_http_status(:see_other)
    expect(Rafelo::Core::Export.where(viewer_id: "7").count).to eq(1)
    expect(ActiveJob::Base.queue_adapter.enqueued_jobs.map { |job| job[:job] })
      .to include(RafeloTrials::Billing::InvoiceExportJob)
  ensure
    ActiveJob::Base.queue_adapter.enqueued_jobs.clear
  end

  it "refuses export without the export permission" do
    read_only = auth_headers(grants: [ "billing:invoice:read" ])
    stub_invoice_upstream(:get, "/invoices", "index.json")
    get "/en/billing/invoices", headers: read_only
    token = page_body.dig("props", "meta", "formToken")

    expect { post "/en/billing/invoices/export", params: { token: token }, headers: read_only }
      .not_to change(Rafelo::Core::Export, :count)
    expect(response).to have_http_status(:forbidden)
  end

  it "lists a finished export as a plain download link and redirects it to a signed URL" do
    finished = Rafelo::Core::Export.create!(
      viewer_id: "7", status: "ready", filename: "invoices.pdf", expires_at: 1.hour.from_now
    )
    finished.file.attach(
      io: StringIO.new("%PDF-1.4\n"),
      filename: "invoices.pdf",
      content_type: "application/pdf"
    )
    expired = Rafelo::Core::Export.create!(
      viewer_id: "7", status: "ready", filename: "old.pdf", expires_at: 1.hour.ago
    )
    expired.file.attach(
      io: StringIO.new("%PDF-1.4\n"),
      filename: "old.pdf",
      content_type: "application/pdf"
    )
    stub_invoice_upstream(:get, "/invoices", "index.json")

    get "/en/billing/invoices", headers: headers

    exports = page_body.dig("props", "data", "exports")
    expect(exports).to eq(
      [ {
        "id" => finished.id.to_s,
        "filename" => "invoices.pdf",
        "href" => "/en/billing/invoices/exports/#{finished.id}"
      } ]
    )

    get exports.first.fetch("href"), headers: headers

    expect(response).to have_http_status(:see_other)
    expect(URI(response.location).path).to start_with("/core/exports/")
  end
end
