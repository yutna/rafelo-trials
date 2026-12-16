import "@testing-library/jest-dom/vitest";
import en from "@billing/locales/en.json";
import th from "@billing/locales/th.json";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import i18next from "i18next";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({
  delete: vi.fn(),
  get: vi.fn(),
}));

vi.mock("@inertiajs/react", () => ({
  router: { delete: inertia.delete, get: inertia.get },
}));

import { InvoicesIndexScreen } from "./index_screen";

const invoice = {
  id: "inv-1",
  number: "INV-1000",
  customerName: "Ada",
  customerEmail: "ada@example.test",
  status: "draft" as const,
  total: { minor: 10000, currency: "THB", exponent: 2 },
  issuedOn: "2026-01-01",
  deleteHref: "/en/billing/invoices/inv-1",
};

const emptyProps = {
  items: [],
  indexHref: "/en/billing/invoices",
  newInvoiceHref: "/en/billing/invoices/new",
  pagination: null,
  can: {},
  meta: { formToken: "token-1" },
};

function screenElement(allowed: boolean) {
  return (
    <I18nProvider locale="en" timeZone="UTC">
      <InvoicesIndexScreen
        items={[invoice]}
        indexHref="/en/billing/invoices"
        newInvoiceHref="/en/billing/invoices/new"
        pagination={null}
        can={{ "invoice.delete": { allowed, reason: allowed ? null : "forbidden" } }}
        meta={{ formToken: "token-1" }}
      />
    </I18nProvider>
  );
}

async function renderEmptyScreen(locale: "en" | "th") {
  await i18next.changeLanguage(locale);
  render(
    <I18nProvider locale={locale} timeZone="UTC">
      <InvoicesIndexScreen {...emptyProps} />
    </I18nProvider>,
  );
}

describe("InvoicesIndexScreen", () => {
  beforeAll(async () => {
    await i18next.init({
      lng: "en",
      fallbackLng: "en",
      interpolation: { escapeValue: false },
      resources: { en: { billing: en }, th: { billing: th } },
    });
  });

  beforeEach(() => {
    inertia.delete.mockClear();
    inertia.get.mockClear();
  });

  it("confirms before deleting and sends the form token", async () => {
    render(screenElement(true));

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.inv-1.delete"));

    expect(screen.getByTestId("billing.invoices.index.delete_dialog")).toBeVisible();
    expect(inertia.delete).not.toHaveBeenCalled();

    await userEvent.click(screen.getByTestId("billing.invoices.index.delete_dialog.cancel"));

    expect(screen.queryByTestId("billing.invoices.index.delete_dialog")).not.toBeInTheDocument();
    expect(inertia.delete).not.toHaveBeenCalled();

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.inv-1.delete"));
    await userEvent.click(screen.getByTestId("billing.invoices.index.delete_dialog.confirm"));

    expect(inertia.delete).toHaveBeenCalledWith("/en/billing/invoices/inv-1", {
      data: { token: "token-1" },
      preserveScroll: true,
    });
  });

  it("hides the delete control when the capability is not allowed", () => {
    render(screenElement(false));

    expect(screen.queryByTestId("billing.invoices.index.row.inv-1.delete")).not.toBeInTheDocument();
    expect(screen.queryByTestId("billing.invoices.index.delete_dialog")).not.toBeInTheDocument();
  });

  it("shows the English empty message from the catalog", async () => {
    await renderEmptyScreen("en");

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });

  it("shows the Thai empty message from the catalog", async () => {
    await renderEmptyScreen("th");

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent("ยังไม่มีใบแจ้งหนี้");
  });
});
