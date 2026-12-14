import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InvoicesList } from "./list";

const invoice = {
  id: "inv-1",
  number: "INV-2026-0001",
  customerName: "Ada Lovelace",
  customerEmail: "ada@example.test",
  status: "issued",
  total: { minor: 125_000, currency: "THB", exponent: 2 },
  issuedOn: "2026-01-01",
};

describe("InvoicesList", () => {
  it("renders the invoice number, customer, status, total and issue date", () => {
    render(<InvoicesList items={[invoice]} emptyLabel="No invoices yet." />);

    expect(screen.getByTestId("billing.invoices.index.list")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.number")).toHaveTextContent(
      "INV-2026-0001",
    );
    const customerCell = screen.getByTestId("billing.invoices.index.row.inv-1.customer");
    expect(customerCell).toHaveTextContent("Ada Lovelace");
    const customerEmail = screen.getByTestId("billing.invoices.index.row.inv-1.customer-email");
    expect(customerEmail).toHaveTextContent("ada@example.test");
    expect(customerEmail.closest("a")).toBeNull();
    expect(customerCell.textContent).toBe("Ada Lovelaceada@example.test");
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.status")).toHaveTextContent(
      "issued",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.total")).toHaveTextContent(
      "1,250.00 THB",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.issued-on")).toHaveTextContent(
      "Jan 1, 2026",
    );
  });

  it("renders the translated empty state", () => {
    render(<InvoicesList items={[]} emptyLabel="No invoices yet." />);

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });
});
