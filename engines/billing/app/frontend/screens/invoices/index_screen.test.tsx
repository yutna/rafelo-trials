import "@testing-library/jest-dom/vitest";
import en from "@billing/locales/en.json";
import th from "@billing/locales/th.json";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import i18next from "i18next";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({
  delete: vi.fn(),
  processing: false,
  transform: vi.fn(),
}));

vi.mock("@inertiajs/react", () => ({
  Link: ({
    href,
    children,
    "data-testid": testId,
  }: {
    href: string;
    children: React.ReactNode;
    "data-testid"?: string;
  }) => (
    <a href={href} data-testid={testId}>
      {children}
    </a>
  ),
  router: { get: vi.fn() },
  useForm: (data: Record<string, string>) => ({
    data,
    errors: {},
    processing: inertia.processing,
    setData: vi.fn(),
    transform: (callback: (values: Record<string, string>) => Record<string, unknown>) => {
      inertia.transform(callback(data));
    },
    delete: (url: string, options?: Record<string, unknown>) => {
      inertia.delete(url, options);
    },
  }),
}));

import { InvoicesIndexScreen } from "./index_screen";

const invoice = {
  id: "inv_1",
  number: "INV-1",
  customerName: "Ada",
  customerEmail: "ada@example.test",
  status: "issued",
  total: { minor: 1250, currency: "THB", exponent: 2 },
  issuedOn: "2026-11-12",
  deleteHref: "/en/billing/invoices/inv_1",
};

const emptyProps = {
  items: [],
  indexHref: "/en/billing/invoices",
  newInvoiceHref: "/en/billing/invoices/new",
  pagination: null,
  can: {
    "invoice.create": { allowed: false, reason: "forbidden" },
    "invoice.delete": { allowed: false, reason: "forbidden" },
  },
  meta: { formToken: "token" },
  errors: {},
};

function screenElement(
  options: {
    canDelete?: boolean;
    formToken?: string;
    errors?: Record<string, string>;
  } = {},
) {
  return (
    <I18nProvider locale="en" timeZone="UTC">
      <InvoicesIndexScreen
        items={[invoice]}
        indexHref="/en/billing/invoices"
        newInvoiceHref="/en/billing/invoices/new"
        pagination={null}
        can={{
          "invoice.create": { allowed: false, reason: "forbidden" },
          "invoice.delete": {
            allowed: options.canDelete ?? true,
            reason: (options.canDelete ?? true) ? null : "forbidden",
          },
        }}
        meta={{ formToken: options.formToken ?? "token-1" }}
        errors={options.errors ?? {}}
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
    inertia.processing = false;
    inertia.delete.mockClear();
    inertia.transform.mockClear();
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

  it("hides the delete control when the viewer may not delete invoices", () => {
    render(screenElement({ canDelete: false }));

    expect(screen.queryByTestId("billing.invoices.index.row.inv_1.delete")).not.toBeInTheDocument();
  });

  it("asks for confirmation and cancels without a delete request", async () => {
    render(screenElement());

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.inv_1.delete"));

    expect(screen.getByTestId("billing.invoices.index.delete-dialog")).toBeVisible();
    expect(inertia.delete).not.toHaveBeenCalled();

    await userEvent.click(screen.getByTestId("billing.invoices.index.delete-dialog.cancel"));

    expect(screen.queryByTestId("billing.invoices.index.delete-dialog")).not.toBeInTheDocument();
    expect(inertia.delete).not.toHaveBeenCalled();
  });

  it("deletes the chosen invoice with the form token from the current props", async () => {
    const view = render(screenElement({ formToken: "token-1" }));

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.inv_1.delete"));
    await userEvent.click(screen.getByTestId("billing.invoices.index.delete-dialog.confirm"));

    expect(inertia.transform).toHaveBeenCalledWith({ token: "token-1" });
    expect(inertia.delete).toHaveBeenCalledWith(
      "/en/billing/invoices/inv_1",
      expect.objectContaining({ preserveScroll: true }),
    );

    view.rerender(screenElement({ formToken: "token-2" }));
    await userEvent.click(screen.getByTestId("billing.invoices.index.row.inv_1.delete"));
    await userEvent.click(screen.getByTestId("billing.invoices.index.delete-dialog.confirm"));

    expect(inertia.transform).toHaveBeenLastCalledWith({ token: "token-2" });
  });

  it("focuses the error summary when the delete returns a base error", async () => {
    const view = render(screenElement());

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.inv_1.delete"));
    await userEvent.click(screen.getByTestId("billing.invoices.index.delete-dialog.confirm"));
    view.rerender(
      screenElement({
        errors: { base: "The invoice could not be deleted. Reload the page and try again." },
      }),
    );

    await waitFor(() => expect(screen.getByTestId("billing.invoices.index.error")).toHaveFocus());
  });

  it("ignores a confirm while a delete is already processing", async () => {
    inertia.processing = true;
    render(screenElement());

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.inv_1.delete"));
    await userEvent.click(screen.getByTestId("billing.invoices.index.delete-dialog.confirm"));

    expect(inertia.delete).not.toHaveBeenCalled();
  });
});
