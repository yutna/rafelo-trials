import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InvoicesList } from "./list";

const invoice = {
  id: "invoice-1",
  number: "INV-1000",
  customerName: "Ada",
  status: "open",
  total: { minor: 100_000, currency: "THB", exponent: 2 },
  issuedOn: "2026-01-01",
};

describe("InvoicesList", () => {
  it("renders the invoice row with customer, status, and formatted total", () => {
    render(<InvoicesList items={[invoice]} emptyLabel="No invoices yet." />);

    const row = screen.getByTestId("billing.invoices.index.row.invoice-1");
    expect(row).toHaveTextContent("INV-1000 · Ada");
    expect(row).toHaveTextContent("1,000.00 THB");
  });

  it("renders the empty state with the translated label", () => {
    render(<InvoicesList items={[]} emptyLabel="No invoices yet." />);

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });
});
