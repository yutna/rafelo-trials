import "@testing-library/jest-dom/vitest";
import type { InvoiceListRow } from "@billing/components/invoices/list.types";

import en from "@billing/locales/en.json";
import th from "@billing/locales/th.json";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import i18next from "i18next";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@inertiajs/react", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
  router: { get: vi.fn(), delete: vi.fn() },
}));

import { router } from "@inertiajs/react";

import { InvoicesIndexContainer } from "./index_container";

const invoice: InvoiceListRow = {
  id: "inv_1",
  number: "INV-1000",
  customerName: "Ada Lovelace",
  customerEmail: "ada@example.test",
  status: "draft",
  total: { minor: 125000, currency: "THB", exponent: 2 },
  issuedOn: "2026-11-12",
  deleteHref: "/en/billing/invoices/inv_1",
};

function container({
  allowed = true,
  allowedDelete = true,
  items = [],
  errors = {},
}: {
  allowed?: boolean;
  allowedDelete?: boolean;
  items?: InvoiceListRow[];
  errors?: Record<string, string>;
} = {}) {
  return (
    <I18nProvider locale="en" timeZone="UTC">
      <InvoicesIndexContainer
        items={items}
        indexHref="/en/billing/invoices"
        newHref="/en/billing/invoices/new"
        pagination={null}
        can={{
          "invoice.create": { allowed, reason: allowed ? null : "forbidden" },
          "invoice.delete": { allowed: allowedDelete, reason: allowedDelete ? null : "forbidden" },
        }}
        meta={{ formToken: "token" }}
        errors={errors}
      />
    </I18nProvider>
  );
}

describe("InvoicesIndexContainer", () => {
  beforeAll(async () => {
    await i18next.init({
      lng: "en",
      fallbackLng: "en",
      interpolation: { escapeValue: false },
      resources: { en: { billing: en }, th: { billing: th } },
    });
  });

  beforeEach(async () => {
    await i18next.changeLanguage("en");
    vi.mocked(router.get).mockClear();
    vi.mocked(router.delete).mockClear();
  });

  it("offers the new invoice link only when the viewer may create", () => {
    const view = render(container({ allowed: true }));

    expect(screen.getByTestId("billing.invoices.index.new.link")).toHaveAttribute(
      "href",
      "/en/billing/invoices/new",
    );

    view.rerender(container({ allowed: false }));

    expect(screen.queryByTestId("billing.invoices.index.new.link")).not.toBeInTheDocument();
  });

  it("hides the row delete control when the viewer may not delete", () => {
    render(container({ allowedDelete: false, items: [invoice] }));

    expect(screen.getByTestId("billing.invoices.index.row.inv_1")).toBeVisible();
    expect(screen.queryByTestId("billing.invoices.index.row.inv_1.delete")).not.toBeInTheDocument();
  });

  it("asks for confirmation before deleting and cancels without a request", async () => {
    render(container({ items: [invoice] }));

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.inv_1.delete"));
    expect(await screen.findByTestId("billing.invoices.index.confirm")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.index.confirm")).toHaveTextContent(
      "Delete invoice INV-1000?",
    );
    expect(screen.getByTestId("billing.invoices.index.confirm")).toHaveTextContent(
      "This cannot be undone.",
    );

    await userEvent.click(screen.getByTestId("billing.invoices.index.confirm.cancel"));
    expect(router.delete).not.toHaveBeenCalled();
    expect(router.get).not.toHaveBeenCalled();

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.inv_1.delete"));
    await userEvent.click(await screen.findByTestId("billing.invoices.index.confirm.confirm"));

    expect(router.delete).toHaveBeenCalledWith("/en/billing/invoices/inv_1", {
      data: { token: "token" },
      preserveScroll: true,
    });
  });

  it("shows a base error from a refused or conflicting delete", () => {
    render(container({ errors: { base: "The record changed since you opened it." } }));

    expect(screen.getByTestId("billing.invoices.index.base-error")).toHaveTextContent(
      "The record changed since you opened it.",
    );
  });
});
