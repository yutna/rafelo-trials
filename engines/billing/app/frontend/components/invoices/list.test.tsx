import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import i18next from "i18next";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import type { InvoiceListRow } from "./list.types";

import { InvoicesList } from "./list";

const invoice: InvoiceListRow = {
  id: "inv_1",
  number: "INV-1000",
  customerName: "Ada Lovelace",
  customerEmail: "ada@example.test",
  status: "draft",
  total: { minor: 125000, currency: "THB", exponent: 2 },
  issuedOn: "2026-11-12",
};

beforeAll(async () => {
  await i18next.init({
    lng: "en",
    resources: {
      en: {
        billing: {
          invoices: {
            title: "Invoices",
            number: "Invoice number",
            customer: "Customer",
            status: "Status",
            total: "Total",
            issued_on: "Issued on",
            statuses: {
              draft: "Draft",
              issued: "Issued",
              paid: "Paid",
              void: "Void",
              open: "Open",
              cancelled: "Cancelled",
            },
          },
        },
      },
      th: {
        billing: {
          invoices: {
            title: "ใบแจ้งหนี้",
            number: "เลขที่ใบแจ้งหนี้",
            customer: "ลูกค้า",
            status: "สถานะ",
            total: "ยอดรวม",
            issued_on: "วันที่ออก",
            statuses: {
              draft: "ฉบับร่าง",
              issued: "ออกแล้ว",
              paid: "ชำระแล้ว",
              void: "ยกเลิก",
              open: "เปิด",
              cancelled: "ยกเลิกแล้ว",
            },
          },
        },
      },
    },
  });
});

beforeEach(async () => {
  await i18next.changeLanguage("en");
});

describe("InvoicesList", () => {
  it("renders every invoice field and the empty state in English", () => {
    render(
      <I18nProvider locale="en" timeZone="UTC">
        <InvoicesList items={[invoice]} emptyLabel="No invoices yet." />
      </I18nProvider>,
    );

    expect(screen.getByTestId("billing.invoices.index.list")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.index.row.inv_1.number")).toHaveTextContent(
      "INV-1000",
    );
    const customerCell = screen.getByTestId("billing.invoices.index.row.inv_1.customer");
    expect(customerCell).toHaveTextContent("Ada Lovelace");
    const customerEmail = screen.getByTestId("billing.invoices.index.row.inv_1.customer_email");
    expect(customerEmail).toHaveTextContent("ada@example.test");
    expect(customerEmail).toHaveClass("text-muted-foreground");
    expect(customerEmail.closest("a")).toBeNull();
    expect(customerCell.textContent).toBe("Ada Lovelaceada@example.test");
    expect(screen.getByTestId("billing.invoices.index.row.inv_1.status")).toHaveTextContent(
      "Draft",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv_1.total")).toHaveTextContent(
      "1,250.00 THB",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv_1.issued_on")).toHaveTextContent(
      "Nov 12, 2026",
    );

    render(
      <I18nProvider locale="en" timeZone="UTC">
        <InvoicesList items={[]} emptyLabel="No invoices yet." />
      </I18nProvider>,
    );
    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });

  it("renders the create-form status labels", () => {
    const open = { ...invoice, id: "inv_open", status: "open" as const };
    const cancelled = { ...invoice, id: "inv_cancelled", status: "cancelled" as const };
    render(
      <I18nProvider locale="en" timeZone="UTC">
        <InvoicesList items={[open, cancelled]} emptyLabel="No invoices yet." />
      </I18nProvider>,
    );

    expect(screen.getByTestId("billing.invoices.index.row.inv_open.status")).toHaveTextContent(
      "Open",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv_cancelled.status")).toHaveTextContent(
      "Cancelled",
    );
  });

  it("shows the Thai status and Buddhist Era year in Thai", async () => {
    await i18next.changeLanguage("th");
    render(
      <I18nProvider locale="th" timeZone="UTC">
        <InvoicesList items={[invoice]} emptyLabel="ยังไม่มีใบแจ้งหนี้" />
      </I18nProvider>,
    );

    expect(screen.getByTestId("billing.invoices.index.row.inv_1.status")).toHaveTextContent(
      "ฉบับร่าง",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv_1.issued_on")).toHaveTextContent(
      "2569",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv_1.issued_on")).not.toHaveTextContent(
      "2026",
    );
  });
});
