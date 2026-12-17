import "@testing-library/jest-dom/vitest";
import { formatDate, formatMoney } from "@design_system/formatters";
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
  customerEmail: "customer.1@example.test",
  status: "draft",
  total: { minor: 1250, currency: "THB", exponent: 2 },
  issuedOn: "2026-11-12",
  deleteHref: "/en/billing/invoices/inv-1",
};

const englishLabels: InvoiceListLabels = {
  number: "Invoice number",
  customer: "Customer name",
  status: "Status",
  total: "Total",
  issuedOn: "Issue date",
  empty: "No invoices yet.",
  statuses: {
    draft: "Draft",
    issued: "Issued",
    paid: "Paid",
    void: "Void",
    open: "Open",
    cancelled: "Cancelled",
  },
  actions: "Actions",
  delete: "Delete",
};

const thaiLabels: InvoiceListLabels = {
  number: "เลขที่ใบแจ้งหนี้",
  customer: "ชื่อลูกค้า",
  status: "สถานะ",
  total: "ยอดรวม",
  issuedOn: "วันที่ออก",
  empty: "ยังไม่มีใบแจ้งหนี้",
  statuses: {
    draft: "ฉบับร่าง",
    issued: "ออกแล้ว",
    paid: "ชำระแล้ว",
    void: "โมฆะ",
    open: "เปิด",
    cancelled: "ยกเลิก",
  },
  actions: "จัดการ",
  delete: "ลบ",
};

function renderList({
  locale = "en",
  labels = englishLabels,
  canDelete = false,
  onDelete = vi.fn(),
}: {
  locale?: string;
  labels?: InvoiceListLabels;
  canDelete?: boolean;
  onDelete?: (row: InvoiceListRow) => void;
} = {}) {
  return render(
    <I18nProvider locale={locale} timeZone="Asia/Bangkok">
      <InvoicesList items={[invoice]} labels={labels} canDelete={canDelete} onDelete={onDelete} />
    </I18nProvider>,
  );
}

describe("InvoicesList", () => {
  it("renders the invoice number, customer name and email, status, total and issue date", () => {
    renderList();

    expect(screen.getByTestId("billing.invoices.index.list")).toBeVisible();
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
      formatMoney(1250, "THB", 2, "en"),
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.issued-on")).toHaveTextContent(
      formatDate("2026-11-12", "en", "Asia/Bangkok"),
    );
  });

  it("renders the open status label", () => {
    render(
      <I18nProvider locale="en" timeZone="Asia/Bangkok">
        <InvoicesList
          items={[{ ...invoice, id: "inv-2", status: "open" }]}
          labels={englishLabels}
          canDelete={false}
          onDelete={vi.fn()}
        />
      </I18nProvider>,
    );

    expect(screen.getByTestId("billing.invoices.index.row.inv-2.status")).toHaveTextContent("Open");
  });

  it("shows the Buddhist Era year and translated labels in Thai", () => {
    renderList({ locale: "th", labels: thaiLabels });

    expect(screen.getByTestId("billing.invoices.index.row.inv-1.status")).toHaveTextContent(
      "ฉบับร่าง",
    );
    const issuedOn = screen.getByTestId("billing.invoices.index.row.inv-1.issued-on");
    expect(issuedOn).toHaveTextContent(formatDate("2026-11-12", "th", "Asia/Bangkok"));
    expect(issuedOn).toHaveTextContent("2569");
  });

  it("renders the translated empty state", () => {
    render(
      <I18nProvider locale="en" timeZone="UTC">
        <InvoicesList items={[]} labels={englishLabels} canDelete={false} onDelete={vi.fn()} />
      </I18nProvider>,
    );

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });

  it("offers the row delete control only when the viewer may delete", async () => {
    const onDelete = vi.fn();
    const view = renderList({ canDelete: false, onDelete });

    expect(screen.queryByTestId("billing.invoices.index.row.inv-1.delete")).not.toBeInTheDocument();

    view.rerender(
      <I18nProvider locale="en" timeZone="Asia/Bangkok">
        <InvoicesList items={[invoice]} labels={englishLabels} canDelete onDelete={onDelete} />
      </I18nProvider>,
    );

    const button = screen.getByTestId("billing.invoices.index.row.inv-1.delete");
    expect(button).toBeVisible();
    await userEvent.click(button);
    expect(onDelete).toHaveBeenCalledWith(invoice);
  });
});
