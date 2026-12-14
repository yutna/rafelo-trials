import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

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
  status: "issued",
  total: { minor: 125_000, currency: "THB", exponent: 2 },
  issuedOn: "2026-01-01",
  deleteHref: "/en/billing/invoices/invoice-1",
};

const pagination = { kind: "offset" as const, page: 1, perPage: 20, total: 1, pageCount: 1 };

function screenElement({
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
        pagination={pagination}
        can={{ "invoice.delete": { allowed, reason: allowed ? null : "forbidden" } }}
        meta={{ formToken: "token" }}
        errors={errors}
      />
    </I18nProvider>
  );
}

describe("InvoicesIndexScreen", () => {
  beforeEach(() => {
    inertia.delete.mockClear();
    inertia.get.mockClear();
  });

  it("hides the delete control from a viewer who cannot delete invoices", () => {
    render(screenElement({ allowed: false }));

    expect(
      screen.queryByTestId("billing.invoices.index.row.invoice-1.delete"),
    ).not.toBeInTheDocument();
  });

  it("deletes only after the confirmation is accepted", async () => {
    render(screenElement({}));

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
    render(screenElement({ errors: { base: "This form has expired. Reload the page." } }));

    expect(screen.getByTestId("billing.invoices.index.base-error")).toHaveTextContent(
      "This form has expired. Reload the page.",
    );
  });
});
