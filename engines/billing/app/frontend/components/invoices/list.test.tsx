import "@testing-library/jest-dom/vitest";
import { i18nName } from "@billing/internal/test_i18n";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import i18next from "i18next";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { InvoicesList } from "./list";

const translations = {
  en: {
    billing: {
      invoices: {
        number: i18nName("invoices.number"),
        customer: i18nName("invoices.customer"),
        status: i18nName("invoices.status"),
        total: i18nName("invoices.total"),
        issued_on: i18nName("invoices.issued_on"),
        statuses: {
          draft: i18nName("invoices.status.draft"),
          issued: "Issued",
          paid: i18nName("invoices.status.paid"),
          void: "Void",
        },
      },
    },
  },
  th: {
    billing: {
      invoices: {
        number: i18nName("invoices.number", "th"),
        customer: i18nName("invoices.customer", "th"),
        status: i18nName("invoices.status", "th"),
        total: i18nName("invoices.total", "th"),
        issued_on: i18nName("invoices.issued_on", "th"),
        statuses: {
          draft: i18nName("invoices.status.draft", "th"),
          issued: "ออกแล้ว",
          paid: i18nName("invoices.status.paid", "th"),
          void: "โมฆะ",
        },
      },
    },
  },
};

const invoice = {
  id: "inv-1",
  number: "INV-1000",
  customerName: "Ada",
  status: "paid" as const,
  total: { minor: 125000, currency: "THB", exponent: 2 },
  issuedOn: "2026-01-15",
};

beforeAll(async () => {
  if (!i18next.isInitialized) {
    await i18next.init({ lng: "en", resources: translations });
  }
});

beforeEach(async () => {
  await i18next.changeLanguage("en");
});

describe("InvoicesList", () => {
  it("renders the invoice fields in a labelled table", () => {
    render(
      <I18nProvider locale="en" timeZone="UTC">
        <InvoicesList items={[invoice]} emptyLabel="No invoices yet." />
      </I18nProvider>,
    );

    expect(screen.getByRole("columnheader", { name: i18nName("invoices.number") })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: i18nName("invoices.customer") })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: i18nName("invoices.status") })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: i18nName("invoices.total") })).toBeVisible();
    expect(
      screen.getByRole("columnheader", { name: i18nName("invoices.issued_on") }),
    ).toBeVisible();
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.number")).toHaveTextContent(
      "INV-1000",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.customer")).toHaveTextContent(
      "Ada",
    );
    expect(
      screen.getByRole("status", { name: i18nName("invoices.status.paid") }),
    ).toHaveTextContent(i18nName("invoices.status.paid"));
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.total")).toHaveTextContent(
      "1,250.00 THB",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.issued_on")).toHaveTextContent(
      "Jan 15, 2026",
    );
  });

  it("uses Thai copy and the Buddhist Era year for a Thai viewer", async () => {
    await i18next.changeLanguage("th");
    render(
      <I18nProvider locale="th" timeZone="UTC">
        <InvoicesList items={[{ ...invoice, status: "draft" }]} emptyLabel="ยังไม่มีใบแจ้งหนี้" />
      </I18nProvider>,
    );

    expect(
      screen.getByRole("columnheader", { name: i18nName("invoices.number", "th") }),
    ).toBeVisible();
    expect(
      screen.getByRole("status", { name: i18nName("invoices.status.draft", "th") }),
    ).toHaveTextContent(i18nName("invoices.status.draft", "th"));
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.issued_on")).toHaveTextContent(
      "2569",
    );
  });

  it("renders the translated empty state", () => {
    render(
      <I18nProvider locale="en" timeZone="UTC">
        <InvoicesList items={[]} emptyLabel="No invoices yet." />
      </I18nProvider>,
    );

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });
});
