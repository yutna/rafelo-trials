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
  deleteHref: "/en/billing/invoices/inv-1",
};

const labels = {
  number: "Invoice number",
  customer: "Customer name",
  status: "Status",
  total: "Total",
  issuedOn: "Issue date",
  actions: "Actions",
  delete: "Delete",
};

function renderList(props: Partial<Parameters<typeof InvoicesList>[0]> = {}, locale = "en") {
  return render(
    <I18nProvider locale={locale} timeZone="UTC">
      <InvoicesList
        items={[invoice]}
        caption="Invoices"
        labels={labels}
        emptyLabel="No invoices yet."
        canDelete={false}
        onDeleteRequest={vi.fn()}
        {...props}
      />
    </I18nProvider>,
  );
}

describe("InvoicesList", () => {
  it("renders the five invoice fields in a design-system data table", async () => {
    renderList();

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
    expect(screen.getByTestId("billing.invoices.index.status.inv-1")).toHaveTextContent("draft");
    expect(screen.getByTestId("billing.invoices.index.table.cell.inv-1.total")).toHaveTextContent(
      "1,250.00 THB",
    );
    expect(
      screen.getByTestId("billing.invoices.index.table.cell.inv-1.issuedOn"),
    ).toHaveTextContent("2026");
    expect(screen.queryByTestId("billing.invoices.index.delete.inv-1")).not.toBeInTheDocument();
  });

  it("renders the empty state with the translated label", async () => {
    renderList({ items: [] });

    await screen.findByTestId("billing.invoices.index.table");
    expect(screen.getByTestId("billing.invoices.index.table.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });

  it("shows the issue date in the Buddhist Era year in Thai", async () => {
    renderList(
      {
        items: [invoice],
        caption: "ใบแจ้งหนี้",
        labels: {
          number: "เลขที่ใบแจ้งหนี้",
          customer: "ชื่อลูกค้า",
          status: "สถานะ",
          total: "ยอดรวม",
          issuedOn: "วันที่ออก",
          actions: "การดำเนินการ",
          delete: "ลบ",
        },
        emptyLabel: "ยังไม่มีใบแจ้งหนี้",
      },
      "th",
    );

    await screen.findByTestId("billing.invoices.index.table");
    expect(
      screen.getByTestId("billing.invoices.index.table.cell.inv-1.issuedOn"),
    ).toHaveTextContent("2569");
  });

  it("shows the customer email beneath the name as muted plain text with its own test id", async () => {
    renderList();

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

  it("offers delete only when allowed and reports the chosen invoice", async () => {
    const onDeleteRequest = vi.fn();
    renderList({ canDelete: true, onDeleteRequest });

    await screen.findByTestId("billing.invoices.index.table");
    const button = screen.getByTestId("billing.invoices.index.delete.inv-1");
    expect(button).toBeVisible();
    expect(button).toHaveTextContent("Delete");

    await userEvent.click(button);

    expect(onDeleteRequest).toHaveBeenCalledWith({
      id: "inv-1",
      number: "INV-1000",
      deleteHref: "/en/billing/invoices/inv-1",
    });
  });
});
