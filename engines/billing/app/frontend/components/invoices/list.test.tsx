import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { InvoiceListRow } from "./list.types";

import { InvoicesList } from "./list";

const columns = {
  number: "Invoice number",
  customer: "Customer",
  status: "Status",
  total: "Total",
  issuedOn: "Issue date",
};

const statusLabels = {
  draft: "Draft",
  issued: "Issued",
  paid: "Paid",
  void: "Void",
};

const invoice: InvoiceListRow = {
  id: "inv-1",
  number: "INV-1000",
  customerName: "Ada",
  customerEmail: "customer.1@example.test",
  status: "draft",
  total: { minor: 125000, currency: "THB", exponent: 2 },
  issuedOn: "2026-11-12",
};

describe("InvoicesList", () => {
  it("renders each requested invoice field with its formatted total and issue date", () => {
    render(
      <InvoicesList
        items={[invoice]}
        emptyLabel="No invoices yet."
        columns={columns}
        statusLabels={statusLabels}
      />,
    );

    expect(screen.getByTestId("billing.invoices.index.list")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.index.row.inv-1")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.number")).toHaveTextContent(
      "INV-1000",
    );
    const customer = screen.getByTestId("billing.invoices.index.row.inv-1.customer");
    const email = screen.getByTestId("billing.invoices.index.row.inv-1.customer_email");
    expect(customer).toHaveTextContent("Ada");
    expect(email).toHaveTextContent("customer.1@example.test");
    expect(email).toHaveClass("text-sm", "text-muted-foreground");
    expect(email.tagName).toBe("SPAN");
    expect(email.closest("a")).toBeNull();
    expect(email.previousElementSibling).toHaveTextContent("Ada");
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.status")).toHaveTextContent(
      "Draft",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.total")).toHaveTextContent(
      "1,250.00 THB",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.issued-on")).toHaveTextContent(
      "Nov 12, 2026",
    );
  });

  it("renders the empty state with the translated label", () => {
    render(
      <InvoicesList
        items={[]}
        emptyLabel="No invoices yet."
        columns={columns}
        statusLabels={statusLabels}
      />,
    );

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });
});
