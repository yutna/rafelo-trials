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
  router: {
    delete: inertia.delete,
    get: inertia.get,
  },
}));

import { InvoicesIndexScreen } from "./index_screen";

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

const pagination = { kind: "offset" as const, page: 1, perPage: 20, total: 1, pageCount: 1 };
const forbidden = { "invoice.delete": { allowed: false, reason: "forbidden" } };

async function renderScreen(locale: "en" | "th") {
  await i18next.changeLanguage(locale);
  render(
    <I18nProvider locale={locale} timeZone="UTC">
      <InvoicesIndexScreen
        items={[]}
        indexHref="/en/billing/invoices"
        newHref="/en/billing/invoices/new"
        pagination={null}
        can={forbidden}
        meta={{ formToken: "token" }}
        errors={{}}
      />
    </I18nProvider>,
  );
}

function deleteScreen({
  allowed = true,
  errors = {},
}: {
  allowed?: boolean;
  errors?: Record<string, string>;
}) {
  return (
    <I18nProvider locale="en" timeZone="UTC">
      <InvoicesIndexScreen
        items={[invoice]}
        indexHref="/en/billing/invoices"
        newHref="/en/billing/invoices/new"
        pagination={pagination}
        can={{ "invoice.delete": { allowed, reason: allowed ? null : "forbidden" } }}
        meta={{ formToken: "token" }}
        errors={errors}
      />
    </I18nProvider>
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

  it("shows the English empty message from the catalog", async () => {
    await renderScreen("en");

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });

  it("shows the Thai empty message from the catalog", async () => {
    await renderScreen("th");

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent("ยังไม่มีใบแจ้งหนี้");
  });

  it("hides the delete control from a viewer who cannot delete invoices", () => {
    render(deleteScreen({ allowed: false }));

    expect(
      screen.queryByTestId("billing.invoices.index.row.invoice-1.delete"),
    ).not.toBeInTheDocument();
  });

  it("deletes only after the confirmation is accepted", async () => {
    render(deleteScreen({}));

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.invoice-1.delete"));

    const dialog = screen.getByTestId("billing.invoices.index.delete.invoice-1.dialog");
    expect(dialog).toBeVisible();
    expect(
      screen.getByTestId("billing.invoices.index.delete.invoice-1.dialog.confirm"),
    ).toBeVisible();

    await userEvent.click(
      screen.getByTestId("billing.invoices.index.delete.invoice-1.dialog.cancel"),
    );
    expect(inertia.delete).not.toHaveBeenCalled();
    expect(
      screen.queryByTestId("billing.invoices.index.delete.invoice-1.dialog"),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.invoice-1.delete"));
    await userEvent.click(
      screen.getByTestId("billing.invoices.index.delete.invoice-1.dialog.confirm"),
    );

    expect(inertia.delete).toHaveBeenCalledWith("/en/billing/invoices/invoice-1", {
      data: { token: "token" },
      preserveScroll: true,
    });
  });

  it("shows the message from a refused delete", () => {
    render(deleteScreen({ errors: { base: "This form has expired. Reload the page." } }));

    expect(screen.getByTestId("billing.invoices.index.base-error")).toHaveTextContent(
      "This form has expired. Reload the page.",
    );
  });
});
