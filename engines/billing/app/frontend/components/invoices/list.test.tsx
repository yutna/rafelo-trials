import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { InvoicesList } from "./list";

const labels = {
  caption: "Invoice list",
  number: "Invoice number",
  customer: "Customer",
  status: "Status",
  total: "Total",
  issuedOn: "Issue date",
  actions: "Actions",
  delete: "Delete",
};

const statusLabels = {
  draft: "Draft",
  issued: "Issued",
  paid: "Paid",
  void: "Void",
};

const invoice = {
  id: "invoice-1",
  number: "INV-1000",
  customerName: "Ada",
  customerEmail: "ada@example.test",
  status: "issued",
  total: { minor: 125_000, currency: "THB", exponent: 2 },
  issuedOn: "2026-01-01",
  deleteHref: "/en/billing/invoices/invoice-1",
};

describe("InvoicesList", () => {
  it("renders every listed invoice field in its row", () => {
    render(
      <InvoicesList
        items={[invoice]}
        emptyLabel="No invoices yet."
        labels={labels}
        statusLabels={statusLabels}
      />,
    );

    const row = screen.getByTestId("billing.invoices.index.row.invoice-1");
    expect(screen.getByTestId("billing.invoices.index.row.invoice-1.number")).toHaveTextContent(
      "INV-1000",
    );
    const customerCell = screen.getByTestId("billing.invoices.index.row.invoice-1.customer");
    expect(customerCell).toHaveTextContent("Ada");
    expect(customerCell.textContent).toBe("Adaada@example.test");
    const customerEmail = screen.getByTestId("billing.invoices.index.row.invoice-1.customer-email");
    expect(customerEmail).toHaveTextContent("ada@example.test");
    expect(customerEmail.closest("a")).toBeNull();
    expect(screen.getByTestId("billing.invoices.index.row.invoice-1.status")).toHaveTextContent(
      "Issued",
    );
    expect(screen.getByTestId("billing.invoices.index.row.invoice-1.total")).toHaveTextContent(
      "1,250.00 THB",
    );
    expect(screen.getByTestId("billing.invoices.index.row.invoice-1.issued-on")).toHaveTextContent(
      "2026",
    );
    expect(row).toBeVisible();
  });

  it("renders the empty state with the translated label", () => {
    render(
      <InvoicesList
        items={[]}
        emptyLabel="No invoices yet."
        labels={labels}
        statusLabels={statusLabels}
      />,
    );

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });

  it("hides the delete control when the viewer cannot delete invoices", () => {
    render(
      <InvoicesList
        items={[invoice]}
        emptyLabel="No invoices yet."
        labels={labels}
        statusLabels={statusLabels}
      />,
    );

    expect(
      screen.queryByTestId("billing.invoices.index.row.invoice-1.delete"),
    ).not.toBeInTheDocument();
    expect(screen.queryByTestId("billing.invoices.index.header.actions")).not.toBeInTheDocument();
  });

  it("asks the container to delete the row from its own control", async () => {
    const onDeleteRequest = vi.fn();
    render(
      <InvoicesList
        items={[invoice]}
        emptyLabel="No invoices yet."
        labels={labels}
        statusLabels={statusLabels}
        onDeleteRequest={onDeleteRequest}
      />,
    );

    expect(screen.getByTestId("billing.invoices.index.header.actions")).toBeVisible();
    const control = screen.getByTestId("billing.invoices.index.row.invoice-1.delete");
    expect(control).toHaveAccessibleName("Delete INV-1000");

    await userEvent.click(control);

    expect(onDeleteRequest).toHaveBeenCalledWith("invoice-1");
  });
});
