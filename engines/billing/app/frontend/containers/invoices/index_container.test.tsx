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
            new: "New invoice",
            empty: "No invoices yet.",
            number: "Number",
            customer: "Customer",
            status: "Status",
            total: "Total",
            issued_on: "Issue date",
            statuses: {
              draft: "Draft",
              issued: "Issued",
              open: "Open",
              paid: "Paid",
              cancelled: "Cancelled",
              void: "Void",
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
  customerEmail: "ada@example.test",
  status: "draft" as const,
  total: { minor: 10000, currency: "THB", exponent: 2 },
  issuedOn: "2026-01-01",
  deleteHref: "/en/billing/invoices/inv-1",
};

function page(canDelete: boolean, errors: Record<string, string> = {}, canCreate = false) {
  return (
    <I18nProvider locale="en" timeZone="UTC">
      <InvoicesIndexScreen
        items={[invoice]}
        indexHref="/en/billing/invoices"
        newHref="/en/billing/invoices/new"
        pagination={null}
        query={{ page: 1, perPage: 25, sort: null, direction: "asc", filters: {} }}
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

  it("offers the new invoice link only when the viewer may create", () => {
    const view = render(page(false));

    expect(screen.queryByTestId("billing.invoices.index.new.link")).not.toBeInTheDocument();

    view.rerender(page(false, {}, true));

    expect(screen.getByTestId("billing.invoices.index.new.link")).toHaveAttribute(
      "href",
      "/en/billing/invoices/new",
    );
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
