import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import i18next from "i18next";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { InvoicesList } from "./list";

const invoice = {
  id: "inv-1",
  number: "INV-1000",
  customerName: "Ada",
  customerEmail: "ada@example.com",
  status: "open",
  total: { minor: 125000, currency: "THB", exponent: 2 },
  issuedOn: "2026-01-01",
  deleteHref: "/en/billing/invoices/inv-1",
};

async function initEnglish() {
  await i18next.init({
    lng: "en",
    ns: ["billing"],
    defaultNS: "billing",
    resources: {
      en: {
        billing: {
          invoices: {
            number: "Invoice number",
            customer: "Customer",
            status: "Status",
            total: "Total",
            issued_on: "Issued on",
            actions: "Actions",
            delete: "Delete",
            statuses: {
              open: "Open",
              paid: "Paid",
              draft: "Draft",
              cancelled: "Cancelled",
            },
          },
        },
      },
    },
  });
}

async function initThai() {
  await i18next.init({
    lng: "th",
    ns: ["billing"],
    defaultNS: "billing",
    resources: {
      th: {
        billing: {
          invoices: {
            number: "เลขที่ใบแจ้งหนี้",
            customer: "ลูกค้า",
            status: "สถานะ",
            total: "ยอดรวม",
            issued_on: "วันที่ออก",
            actions: "การดำเนินการ",
            delete: "ลบ",
            statuses: {
              open: "เปิด",
              paid: "ชำระแล้ว",
              draft: "ฉบับร่าง",
              cancelled: "ยกเลิก",
            },
          },
        },
      },
    },
  });
}

function element(
  items: (typeof invoice)[],
  options: {
    canDelete?: boolean;
    deleteLabel?: string;
    onDelete?: (row: typeof invoice) => void;
  } = {},
) {
  return (
    <I18nProvider locale={i18next.language} timeZone="UTC">
      <InvoicesList
        items={items}
        emptyLabel="No invoices yet."
        canDelete={options.canDelete}
        deleteLabel={options.deleteLabel}
        onDelete={options.onDelete}
      />
    </I18nProvider>
  );
}

function renderList(
  items: (typeof invoice)[],
  options: {
    canDelete?: boolean;
    deleteLabel?: string;
    onDelete?: (row: typeof invoice) => void;
  } = {},
) {
  return render(element(items, options));
}

describe("InvoicesList", () => {
  beforeEach(async () => {
    await initEnglish();
  });

  it("renders the invoice row fields, translated status, formatted total and date", () => {
    renderList([invoice]);

    expect(screen.getByTestId("billing.invoices.index.list")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.index.row.inv-1")).toHaveTextContent("INV-1000");
    expect(screen.getByTestId("billing.invoices.index.row.inv-1")).toHaveTextContent("Ada");
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.status")).toHaveTextContent("Open");
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.total")).toHaveTextContent(
      "1,250.00 THB",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.issued")).toHaveTextContent(
      "Jan 1, 2026",
    );
  });

  it("shows the customer email beneath the name as muted plain text with its own test id", () => {
    renderList([invoice]);

    const customer = screen.getByTestId("billing.invoices.index.row.inv-1.customer");
    const email = screen.getByTestId("billing.invoices.index.row.inv-1.customer_email");

    expect(email).toHaveTextContent(/^ada@example\.com$/);
    expect(email).toHaveClass("text-muted-foreground");
    expect(email.tagName).toBe("SPAN");
    expect(email.closest("a")).toBeNull();
    expect(customer.children[0]).toHaveTextContent("Ada");
    expect(customer.children[1]).toBe(email);
  });

  it("shows translated statuses for open, paid, draft, and cancelled invoices", () => {
    renderList([
      { ...invoice, id: "inv-1", status: "open" },
      { ...invoice, id: "inv-2", status: "paid" },
      { ...invoice, id: "inv-3", status: "draft" },
      { ...invoice, id: "inv-4", status: "cancelled" },
    ]);

    expect(screen.getByTestId("billing.invoices.index.row.inv-1.status")).toHaveTextContent("Open");
    expect(screen.getByTestId("billing.invoices.index.row.inv-2.status")).toHaveTextContent("Paid");
    expect(screen.getByTestId("billing.invoices.index.row.inv-3.status")).toHaveTextContent(
      "Draft",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-4.status")).toHaveTextContent(
      "Cancelled",
    );
  });

  it("formats the issue date in the Buddhist Era for Thai and translates open and cancelled", async () => {
    await initThai();
    renderList([
      { ...invoice, status: "open" },
      { ...invoice, id: "inv-2", status: "cancelled" },
    ]);

    expect(screen.getByTestId("billing.invoices.index.row.inv-1.status")).toHaveTextContent("เปิด");
    expect(screen.getByTestId("billing.invoices.index.row.inv-2.status")).toHaveTextContent(
      "ยกเลิก",
    );
    const issued = screen.getByTestId("billing.invoices.index.row.inv-1.issued");
    expect(issued).toHaveTextContent("2569");
    expect(issued).not.toHaveTextContent("2026");
  });

  it("renders the translated empty state", () => {
    renderList([]);

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });

  it("hides the delete control without the capability and reports the row when allowed", async () => {
    const onDelete = vi.fn();
    const view = renderList([invoice], { canDelete: false, onDelete });
    expect(screen.queryByTestId("billing.invoices.index.row.inv-1.delete")).toBeNull();

    view.rerender(element([invoice], { canDelete: true, deleteLabel: "Delete", onDelete }));

    const deleteButton = screen.getByTestId("billing.invoices.index.row.inv-1.delete");
    expect(deleteButton).toBeVisible();
    expect(deleteButton).toHaveAccessibleName("Delete");
    await userEvent.click(deleteButton);
    expect(onDelete).toHaveBeenCalledWith(invoice);
  });
});
