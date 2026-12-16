import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InvoicesList } from "./list";

const labels = {
  number: "Invoice number",
  customerName: "Customer name",
  status: "Status",
  total: "Total",
  issuedOn: "Issue date",
};

const invoice = {
  id: "invoice-1",
  number: "INV-1000",
  customerName: "Acme Co.",
  status: "issued",
  total: { minor: 125000, currency: "THB", exponent: 2 },
  issuedOn: "2026-01-15",
};

describe("InvoicesList", () => {
  it("renders the invoice fields with formatted total and issue date", () => {
    render(<InvoicesList items={[invoice]} emptyLabel="No invoices yet." labels={labels} />);

    const table = screen.getByTestId("billing.invoices.index.list");
    expect(table).toBeVisible();
    expect(table).toHaveTextContent("Invoice number");
    expect(table).toHaveTextContent("Customer name");
    expect(table).toHaveTextContent("Status");
    expect(table).toHaveTextContent("Total");
    expect(table).toHaveTextContent("Issue date");
    const row = screen.getByTestId("billing.invoices.index.row.invoice-1");
    expect(row).toHaveTextContent("INV-1000");
    expect(row).toHaveTextContent("Acme Co.");
    expect(row).toHaveTextContent("issued");
    expect(row).toHaveTextContent("1,250.00 THB");
    expect(row).toHaveTextContent("Jan 15, 2026");
  });

  it("renders the translated empty state", () => {
    render(<InvoicesList items={[]} emptyLabel="No invoices yet." labels={labels} />);

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });
});
