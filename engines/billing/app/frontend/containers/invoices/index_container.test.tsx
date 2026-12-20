import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@design_system/i18n_provider";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import i18next from "i18next";
import { beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({
  get: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("@inertiajs/react", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
  router: {
    get: inertia.get,
    delete: inertia.delete,
  },
}));

import { InvoicesIndexContainer } from "./index_container";

const invoice = {
  id: "inv-1",
  number: "INV-1000",
  customerName: "Ada",
  customerEmail: "ada@example.com",
  status: "draft",
  total: { minor: 125000, currency: "THB", exponent: 2 },
  issuedOn: "2026-01-01",
  deleteHref: "/en/billing/invoices/inv-1?direction=asc&page=1&per_page=25",
};

async function initBilling() {
  if (!i18next.isInitialized) {
    await i18next.init({
      lng: "en",
      fallbackLng: "en",
      resources: { en: { translation: {} } },
      interpolation: { escapeValue: false },
    });
  }
  i18next.addResourceBundle(
    "en",
    "billing",
    {
      invoices: {
        title: "Invoices",
        new: "New invoice",
        number: "Invoice number",
        customer: "Customer name",
        status: "Status",
        total: "Total",
        issued_on: "Issue date",
        empty: "No invoices yet.",
        pagination: "Pagination",
        previous: "Previous",
        next: "Next",
        actions: "Actions",
        delete: "Delete",
        cancel: "Cancel",
        delete_title: "Delete invoice?",
        delete_message: "Delete invoice {{number}}? This cannot be undone.",
        deleted: "Invoice deleted.",
        delete_conflict: "The invoice changed since you opened it. Reload the page and try again.",
        delete_invalid: "The invoice could not be deleted because the request was not valid.",
      },
    },
    true,
    true,
  );
  await i18next.changeLanguage("en");
}

function element(
  options: {
    canCreate?: boolean;
    canDelete?: boolean;
    errors?: Record<string, string>;
  } = {},
) {
  const canCreate = options.canCreate ?? false;
  const canDelete = options.canDelete ?? false;
  return (
    <I18nProvider locale="en" timeZone="UTC">
      <InvoicesIndexContainer
        items={[invoice]}
        indexHref="/en/billing/invoices"
        newInvoiceHref="/en/billing/invoices/new"
        meta={{ formToken: "token-1" }}
        pagination={null}
        can={{
          "invoice.create": {
            allowed: canCreate,
            reason: canCreate ? null : "forbidden",
          },
          "invoice.delete": {
            allowed: canDelete,
            reason: canDelete ? null : "forbidden",
          },
        }}
        errors={options.errors ?? {}}
      />
    </I18nProvider>
  );
}

function renderContainer(
  options: {
    canCreate?: boolean;
    canDelete?: boolean;
    errors?: Record<string, string>;
  } = {},
) {
  return render(element(options));
}

describe("InvoicesIndexContainer", () => {
  beforeEach(async () => {
    await initBilling();
    inertia.get.mockClear();
    inertia.delete.mockClear();
  });

  it("offers the new invoice link when the viewer may create invoices", async () => {
    renderContainer({ canCreate: true });

    await screen.findByTestId("billing.invoices.index.table");
    const link = screen.getByTestId("billing.invoices.index.new.link");
    expect(link).toHaveAttribute("href", "/en/billing/invoices/new");
    expect(screen.getByTestId("billing.invoices.index.new")).toHaveTextContent("New invoice");
  });

  it("hides the new invoice link when the viewer may not create invoices", async () => {
    renderContainer({ canCreate: false });

    await screen.findByTestId("billing.invoices.index.table");
    expect(screen.queryByTestId("billing.invoices.index.new.link")).toBeNull();
  });

  it("hides the delete control when the capability is not allowed", async () => {
    renderContainer({ canDelete: false });

    await screen.findByTestId("billing.invoices.index.table");
    expect(screen.queryByTestId("billing.invoices.index.row.inv-1.delete")).toBeNull();
    expect(screen.queryByTestId("billing.invoices.index.delete.dialog")).toBeNull();
  });

  it("asks for confirmation naming the invoice and cancelling makes no request", async () => {
    renderContainer({ canDelete: true });
    await screen.findByTestId("billing.invoices.index.table");

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.inv-1.delete"));

    const dialog = await screen.findByTestId("billing.invoices.index.delete.dialog");
    expect(dialog).toHaveTextContent("Delete invoice?");
    expect(dialog).toHaveTextContent("Delete invoice INV-1000? This cannot be undone.");

    await userEvent.click(screen.getByTestId("billing.invoices.index.delete.dialog.cancel"));

    expect(screen.queryByTestId("billing.invoices.index.delete.dialog")).toBeNull();
    expect(inertia.delete).not.toHaveBeenCalled();
  });

  it("confirms with one DELETE carrying the form token and closes when finished", async () => {
    renderContainer({ canDelete: true });
    await screen.findByTestId("billing.invoices.index.table");

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.inv-1.delete"));
    const confirm = await screen.findByTestId("billing.invoices.index.delete.dialog.confirm");

    await userEvent.click(confirm);
    await userEvent.click(confirm);

    expect(inertia.delete).toHaveBeenCalledTimes(1);
    expect(inertia.delete).toHaveBeenCalledWith(
      invoice.deleteHref,
      expect.objectContaining({
        data: { token: "token-1" },
        preserveScroll: true,
        preserveState: true,
      }),
    );

    const options = inertia.delete.mock.calls[0]?.[1] as { onFinish?: () => void };
    act(() => options.onFinish?.());

    expect(screen.queryByTestId("billing.invoices.index.delete.dialog")).toBeNull();
  });

  it("renders a translated base error after a rejected delete", async () => {
    renderContainer({
      canDelete: true,
      errors: { base: "The invoice changed since you opened it. Reload the page and try again." },
    });
    await screen.findByTestId("billing.invoices.index.table");

    expect(screen.getByTestId("billing.invoices.index.base-error")).toHaveTextContent(
      "The invoice changed since you opened it. Reload the page and try again.",
    );
  });
});
