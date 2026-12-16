import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { InvoiceListRow } from "./list.types";

import { InvoicesList } from "./list";

const columns = {
  number: "Invoice number",
  customer: "Customer",
  status: "Status",
  total: "Total",
  issuedOn: "Issue date",
  actions: "Actions",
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
  deleteHref: null,
};

describe("InvoicesList", () => {
  it("renders each requested invoice field with its formatted total and issue date", () => {
    render(
      <InvoicesList
        items={[invoice]}
        emptyLabel="No invoices yet."
        columns={columns}
        statusLabels={statusLabels}
        deleteLabel="Delete"
        onDelete={() => undefined}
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

  it("renders a delete control only for a row with a delete URL", async () => {
    const onDelete = vi.fn();
    render(
      <InvoicesList
        items={[
          { ...invoice, id: "inv-1", deleteHref: "/en/billing/invoices/inv-1" },
          { ...invoice, id: "inv-2", deleteHref: null },
        ]}
        emptyLabel="No invoices yet."
        columns={columns}
        statusLabels={statusLabels}
        deleteLabel="Delete"
        onDelete={onDelete}
      />,
    );

    expect(screen.getByTestId("billing.invoices.index.row.inv-1.delete")).toBeVisible();
    expect(screen.queryByTestId("billing.invoices.index.row.inv-2.delete")).not.toBeInTheDocument();

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.inv-1.delete"));
    expect(onDelete).toHaveBeenCalledWith("inv-1");
  });

  it("renders the empty state with the translated label", () => {
    render(
      <InvoicesList
        items={[]}
        emptyLabel="No invoices yet."
        columns={columns}
        statusLabels={statusLabels}
        deleteLabel="Delete"
        onDelete={() => undefined}
      />,
    );

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });
});
