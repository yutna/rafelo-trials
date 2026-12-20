import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { InvoicesList } from "./list";

const invoice = {
  id: "inv-1",
  number: "INV-1000",
  customerName: "Ada",
  customerEmail: "ada@example.com",
  status: "draft",
  total: { minor: 125000, currency: "THB", exponent: 2 },
  issuedOn: "2026-01-01",
  deleteHref: "/en/billing/invoices/inv-1?page=1&per_page=25",
};

const labels = {
  number: "Invoice number",
  customer: "Customer name",
  status: "Status",
  total: "Total",
  issuedOn: "Issue date",
  actions: "Actions",
};

function element(
  items: (typeof invoice)[],
  options: {
    canDelete?: boolean;
    deleteLabel?: string;
    onDelete?: (row: typeof invoice) => void;
  } = {},
) {
  return (
    <InvoicesList
      items={items}
      caption="Invoices"
      labels={labels}
      emptyLabel="No invoices yet."
      canDelete={options.canDelete}
      deleteLabel={options.deleteLabel}
      onDelete={options.onDelete}
    />
  );
}

describe("InvoicesList", () => {
  it("renders the five invoice fields in a design-system data table", async () => {
    render(
      <InvoicesList
        items={[invoice]}
        caption="Invoices"
        labels={labels}
        emptyLabel="No invoices yet."
      />,
    );

    const table = await screen.findByTestId("billing.invoices.index.table");
    expect(table).toHaveTextContent(labels.number);
    expect(table).toHaveTextContent(labels.customer);
    expect(table).toHaveTextContent(labels.status);
    expect(table).toHaveTextContent(labels.total);
    expect(table).toHaveTextContent(labels.issuedOn);
    expect(table).toHaveTextContent("Invoices");

    expect(screen.getByTestId("billing.invoices.index.table.cell.inv-1.number")).toHaveTextContent(
      "INV-1000",
    );
    expect(
      screen.getByTestId("billing.invoices.index.table.cell.inv-1.customerName"),
    ).toHaveTextContent("Ada");
    expect(screen.getByTestId("billing.invoices.index.table.cell.inv-1.status")).toHaveTextContent(
      "draft",
    );
    expect(screen.getByTestId("billing.invoices.index.table.cell.inv-1.total")).toHaveTextContent(
      "1,250.00 THB",
    );
    expect(
      screen.getByTestId("billing.invoices.index.table.cell.inv-1.issuedOn"),
    ).toHaveTextContent("2026");
    expect(screen.queryByTestId("billing.invoices.index.row.inv-1.delete")).toBeNull();
  });

  it("shows the customer email beneath the name as muted plain text with its own test id", async () => {
    render(
      <InvoicesList
        items={[invoice]}
        caption="Invoices"
        labels={labels}
        emptyLabel="No invoices yet."
      />,
    );

    await screen.findByTestId("billing.invoices.index.table");
    const customerCell = screen.getByTestId("billing.invoices.index.table.cell.inv-1.customerName");
    const email = screen.getByTestId("billing.invoices.index.row.inv-1.customer_email");

    expect(email).toHaveTextContent(/^ada@example\.com$/);
    expect(email).toHaveClass("block", "text-muted-foreground");
    expect(email.tagName).toBe("SPAN");
    expect(email.closest("a")).toBeNull();
    expect(customerCell.children[0]).toHaveTextContent("Ada");
    expect(customerCell.children[1]).toBe(email);
    expect(customerCell).not.toHaveTextContent("Email");
  });

  it("renders the empty state with the translated label", async () => {
    render(
      <InvoicesList items={[]} caption="Invoices" labels={labels} emptyLabel="No invoices yet." />,
    );

    await screen.findByTestId("billing.invoices.index.table");
    expect(screen.getByTestId("billing.invoices.index.table.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });

  it("shows the issue date in the Buddhist Era year in Thai", async () => {
    render(
      <I18nProvider locale="th" timeZone="Asia/Bangkok">
        <InvoicesList
          items={[invoice]}
          caption="ใบแจ้งหนี้"
          labels={labels}
          emptyLabel="ยังไม่มีใบแจ้งหนี้"
        />
      </I18nProvider>,
    );

    await screen.findByTestId("billing.invoices.index.table");
    expect(
      screen.getByTestId("billing.invoices.index.table.cell.inv-1.issuedOn"),
    ).toHaveTextContent("2569");
  });

  it("hides the delete control without the capability and reports the row when allowed", async () => {
    const onDelete = vi.fn();
    const view = render(element([invoice], { canDelete: false, onDelete }));
    await screen.findByTestId("billing.invoices.index.table");
    expect(screen.queryByTestId("billing.invoices.index.row.inv-1.delete")).toBeNull();

    view.rerender(element([invoice], { canDelete: true, deleteLabel: "Delete", onDelete }));

    const deleteButton = await screen.findByTestId("billing.invoices.index.row.inv-1.delete");
    expect(deleteButton).toBeVisible();
    expect(deleteButton).toHaveTextContent("Delete");
    await userEvent.click(deleteButton);
    expect(onDelete).toHaveBeenCalledWith(invoice);
  });
});
