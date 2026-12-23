import "@testing-library/jest-dom/vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({
  delete: vi.fn(),
  get: vi.fn(),
}));

vi.mock("@inertiajs/react", () => ({
  router: { delete: inertia.delete, get: inertia.get },
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@billing/i18n", () => ({
  useBillingTranslation: () => (key: string, options?: Record<string, unknown>) =>
    options?.number ? `${key}:${String(options.number)}` : key,
}));

import { InvoicesIndexContainer } from "./index_container";

const invoice = {
  id: "invoice-1",
  number: "INV-1001",
  customerName: "Ada Lovelace",
  customerEmail: "ada@example.com",
  status: "open",
  total: { minor: 125000, currency: "THB", exponent: 2 },
  issuedOn: "2026-11-12",
  deleteHref: "/en/billing/invoices/invoice-1",
};

function container(
  options: {
    canCreate?: boolean;
    canDelete?: boolean;
    formToken?: string;
    errors?: Record<string, string>;
  } = {},
) {
  return (
    <InvoicesIndexContainer
      items={[invoice]}
      indexHref="/en/billing/invoices"
      newInvoiceHref="/en/billing/invoices/new"
      pagination={null}
      can={{
        "invoice.create": {
          allowed: options.canCreate ?? false,
          reason: options.canCreate ? null : "forbidden",
        },
        "invoice.delete": {
          allowed: options.canDelete ?? true,
          reason: options.canDelete === false ? "forbidden" : null,
        },
      }}
      meta={{ formToken: options.formToken ?? "token-1" }}
      errors={options.errors ?? {}}
    />
  );
}

describe("InvoicesIndexContainer", () => {
  beforeEach(() => {
    inertia.delete.mockClear();
    inertia.get.mockClear();
  });

  it("shows the new-invoice link only when the create capability allows it", () => {
    const view = render(container({ canCreate: false }));
    expect(screen.queryByTestId("billing.invoices.index.new.link")).not.toBeInTheDocument();

    view.rerender(container({ canCreate: true }));
    expect(screen.getByTestId("billing.invoices.index.new.link")).toHaveAttribute(
      "href",
      "/en/billing/invoices/new",
    );
  });

  it("asks for confirmation before deleting and keeps the delete call on cancel", async () => {
    render(container());

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.invoice-1.delete"));

    expect(screen.getByTestId("billing.invoices.index.delete_confirm")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.index.delete_confirm")).toHaveAttribute(
      "aria-label",
      "invoices.delete_title:INV-1001",
    );

    await userEvent.click(screen.getByTestId("billing.invoices.index.delete_confirm.cancel"));

    expect(inertia.delete).not.toHaveBeenCalled();
    expect(screen.queryByTestId("billing.invoices.index.delete_confirm")).not.toBeInTheDocument();
  });

  it("deletes the confirmed invoice with the current form token and keeps the page", async () => {
    const view = render(container());

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.invoice-1.delete"));
    view.rerender(container({ formToken: "token-2" }));
    await userEvent.click(screen.getByTestId("billing.invoices.index.delete_confirm.confirm"));

    expect(inertia.delete).toHaveBeenCalledWith(
      "/en/billing/invoices/invoice-1",
      expect.objectContaining({
        data: { token: "token-2" },
        preserveScroll: true,
      }),
    );

    const options = inertia.delete.mock.calls[0]?.[1];
    expect(options.onSuccess).toEqual(expect.any(Function));
    expect(screen.getByTestId("billing.invoices.index.delete_confirm")).toBeVisible();
    act(() => options.onSuccess());
    expect(screen.queryByTestId("billing.invoices.index.delete_confirm")).not.toBeInTheDocument();
  });

  it("does not offer deletion to a viewer without the permission", () => {
    render(container({ canDelete: false }));

    expect(
      screen.queryByTestId("billing.invoices.index.row.invoice-1.delete"),
    ).not.toBeInTheDocument();
  });

  it("shows and focuses the base error returned after a failed delete", () => {
    const view = render(container());

    view.rerender(container({ errors: { base: "The record changed since you opened it." } }));

    expect(screen.getByTestId("billing.invoices.index.base-error")).toHaveTextContent(
      "The record changed since you opened it.",
    );
    expect(screen.getByTestId("billing.invoices.index.base-error")).toHaveFocus();
  });
});
