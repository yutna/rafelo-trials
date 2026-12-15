import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InvoicesList } from "./list";

const invoice = {
  id: "invoice-1",
  number: "INV-1000",
  status: "paid" as const,
  total: { minor: 125000, currency: "THB", exponent: 2 },
  issuedOn: "2026-01-01",
};

describe("InvoicesList", () => {
  it("renders a row with its formatted total and date", () => {
    render(
      <InvoicesList items={[invoice]} emptyLabel="No invoices" statusLabels={{ paid: "Paid" }} />,
    );

    expect(screen.getByTestId("billing.invoices.index.row.invoice-1")).toHaveTextContent(
      "INV-1000",
    );
    expect(screen.getByTestId("billing.invoices.index.row.invoice-1")).toHaveTextContent("Paid");
    expect(screen.getByTestId("billing.invoices.index.row.invoice-1")).toHaveTextContent(
      "1,250.00 THB",
    );
  });

  it("renders the empty state with the translated label", () => {
    render(<InvoicesList items={[]} emptyLabel="No invoices" statusLabels={{}} />);

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent("No invoices");
  });
});
