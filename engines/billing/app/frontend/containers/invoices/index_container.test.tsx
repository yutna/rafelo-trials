import "@testing-library/jest-dom/vitest";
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

import { InvoicesIndexScreen } from "@billing/screens/invoices/index_screen";

beforeAll(async () => {
  await i18next.init({
    lng: "en",
    ns: ["billing"],
    defaultNS: "billing",
    resources: {
      en: {
        billing: {
          invoices: {
            title: "Invoices",
            empty: "No invoices yet.",
            number: "Invoice number",
            customer: "Customer name",
            status: "Status",
            total: "Total",
            issued_on: "Issue date",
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
            cancel: "Cancel",
            delete_title: "Delete invoice?",
            delete_message: "Delete invoice {{number}}? This cannot be undone.",
          },
        },
      },
    },
  });
});

const invoice = {
  id: "inv-1",
  number: "INV-1000",
  customerName: "Ada",
  customerEmail: "customer.1@example.test",
  status: "draft",
  total: { minor: 1250, currency: "THB", exponent: 2 },
  issuedOn: "2026-11-12",
  deleteHref: "/en/billing/invoices/inv-1",
};

function page(canDelete: boolean, errors: Record<string, string> = {}) {
  return (
    <I18nProvider locale="en" timeZone="UTC">
      <InvoicesIndexScreen
        items={[invoice]}
        indexHref="/en/billing/invoices"
        newInvoiceHref="/en/billing/invoices/new"
        pagination={null}
        query={{ page: 1, perPage: 25, sort: null, direction: "asc", filters: {} }}
        can={{
          "invoice.create": { allowed: false, reason: "forbidden" },
          "invoice.delete": {
            allowed: canDelete,
            reason: canDelete ? null : "forbidden",
          },
        }}
        meta={{ formToken: "token-1" }}
        errors={errors}
      />
    </I18nProvider>
  );
}

describe("InvoicesIndexContainer", () => {
  beforeEach(() => {
    inertia.delete.mockClear();
    inertia.get.mockClear();
  });

  it("confirms in a dialog before deleting and keeps the viewer on the page", async () => {
    render(page(true));

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.inv-1.delete"));

    const dialog = screen.getByTestId("billing.invoices.index.delete-dialog");
    expect(dialog).toBeVisible();
    expect(dialog).toHaveTextContent("INV-1000");
    expect(inertia.delete).not.toHaveBeenCalled();

    await userEvent.click(screen.getByTestId("billing.invoices.index.delete-dialog.confirm"));

    expect(inertia.delete).toHaveBeenCalledWith(
      "/en/billing/invoices/inv-1",
      expect.objectContaining({
        data: expect.objectContaining({ token: "token-1", page: 1, perPage: 25 }),
        preserveScroll: true,
      }),
    );
    expect(screen.queryByTestId("billing.invoices.index.delete-dialog")).not.toBeInTheDocument();
  });

  it("cancels the dialog without deleting", async () => {
    render(page(true));

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.inv-1.delete"));
    await userEvent.click(screen.getByTestId("billing.invoices.index.delete-dialog.cancel"));

    expect(inertia.delete).not.toHaveBeenCalled();
    expect(screen.queryByTestId("billing.invoices.index.delete-dialog")).not.toBeInTheDocument();
  });

  it("hides the delete control when the viewer is not allowed to delete", () => {
    render(page(false));

    expect(screen.queryByTestId("billing.invoices.index.row.inv-1.delete")).not.toBeInTheDocument();
    expect(screen.queryByTestId("billing.invoices.index.delete-dialog")).not.toBeInTheDocument();
  });

  it("shows the base error returned by the server", () => {
    render(page(true, { base: "The record changed since you opened it." }));

    expect(screen.getByTestId("billing.invoices.index.error")).toHaveTextContent(
      "The record changed since you opened it.",
    );
  });
});
