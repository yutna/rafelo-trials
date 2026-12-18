import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { InvoiceListLabels, InvoiceListRow } from "./list.types";

import { InvoicesList } from "./list";

const invoice: InvoiceListRow = {
  id: "inv-1",
  number: "INV-1000",
  customerName: "Ada",
  customerEmail: "ada@example.test",
  status: "draft",
  total: { minor: 10000, currency: "THB", exponent: 2 },
  issuedOn: "2026-01-01",
  deleteHref: "/en/billing/invoices/inv-1",
};

const labels: InvoiceListLabels = {
  number: "Number",
  customer: "Customer",
  status: "Status",
  total: "Total",
  issuedOn: "Issue date",
  statuses: {
    draft: "Draft",
    issued: "Issued",
    open: "Open",
    paid: "Paid",
    cancelled: "Cancelled",
    void: "Void",
  },
  actions: "Actions",
  delete: "Delete",
};

describe("InvoicesList", () => {
  it("renders a row with its number, customer, status, total and issue date", () => {
    render(
      <InvoicesList
        items={[invoice]}
        emptyLabel="No invoices yet."
        labels={labels}
        canDelete={false}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByTestId("billing.invoices.index.list")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.number")).toHaveTextContent(
      "INV-1000",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.customer")).toHaveTextContent(
      "Ada",
    );
    const email = screen.getByTestId("billing.invoices.index.row.inv-1.customer_email");
    expect(email).toHaveTextContent("ada@example.test");
    expect(email).toHaveClass("text-muted-foreground");
    expect(email.closest("a")).toBeNull();
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.status")).toHaveTextContent(
      "Draft",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.total")).toHaveTextContent(
      "100.00 THB",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.issued_on")).toHaveTextContent(
      "Jan 1, 2026",
    );
  });

  it("renders the translated empty state", () => {
    render(
      <InvoicesList
        items={[]}
        emptyLabel="No invoices yet."
        labels={labels}
        canDelete={false}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });

  it("renders the Thai status and Buddhist Era date when the locale is th", () => {
    const thaiLabels: InvoiceListLabels = {
      ...labels,
      statuses: {
        draft: "ร่าง",
        issued: "ออกแล้ว",
        open: "เปิด",
        paid: "ชำระแล้ว",
        cancelled: "ยกเลิก",
        void: "โมฆะ",
      },
    };
    render(
      <I18nProvider locale="th" timeZone="Asia/Bangkok">
        <InvoicesList
          items={[invoice]}
          emptyLabel="ยังไม่มีใบแจ้งหนี้"
          labels={thaiLabels}
          canDelete={false}
          onDelete={vi.fn()}
        />
      </I18nProvider>,
    );

    expect(screen.getByTestId("billing.invoices.index.row.inv-1.status")).toHaveTextContent("ร่าง");
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.issued_on")).toHaveTextContent(
      "2569",
    );
  });

  it("offers the row delete control only when the viewer may delete", async () => {
    const onDelete = vi.fn();
    const view = render(
      <InvoicesList
        items={[invoice]}
        emptyLabel="No invoices yet."
        labels={labels}
        canDelete={false}
        onDelete={onDelete}
      />,
    );

    expect(screen.queryByTestId("billing.invoices.index.row.inv-1.delete")).not.toBeInTheDocument();

    view.rerender(
      <InvoicesList
        items={[invoice]}
        emptyLabel="No invoices yet."
        labels={labels}
        canDelete
        onDelete={onDelete}
      />,
    );

    const button = screen.getByTestId("billing.invoices.index.row.inv-1.delete");
    expect(button).toBeVisible();
    await userEvent.click(button);
    expect(onDelete).toHaveBeenCalledWith(invoice);
  });
});
