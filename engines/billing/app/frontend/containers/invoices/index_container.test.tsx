import "@testing-library/jest-dom/vitest";
import en from "@billing/locales/en.json";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import i18next from "i18next";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({ delete: vi.fn(), get: vi.fn() }));

vi.mock("@inertiajs/react", () => ({
  Link: ({
    href,
    children,
    ...props
  }: { href: string; children: React.ReactNode } & Record<string, unknown>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
  router: { delete: inertia.delete, get: inertia.get },
}));

import { InvoicesIndexContainer } from "./index_container";

const invoices = [
  {
    id: "inv_1",
    number: "INV-1000",
    customerName: "Ada",
    customerEmail: "ada@example.test",
    status: "draft" as const,
    total: { minor: 125000, currency: "THB", exponent: 2 },
    issuedOn: "2026-01-15",
    deleteHref: "/en/billing/invoices/inv_1",
  },
];

function renderContainer(canDelete = true, canCreate = false) {
  return render(
    <I18nProvider locale="en" timeZone="UTC">
      <InvoicesIndexContainer
        items={invoices}
        indexHref="/en/billing/invoices"
        newHref="/en/billing/invoices/new"
        pagination={null}
        meta={{ formToken: "token" }}
        can={{
          "invoice.create": { allowed: canCreate, reason: canCreate ? null : "forbidden" },
          "invoice.delete": { allowed: canDelete, reason: canDelete ? null : "forbidden" },
        }}
      />
    </I18nProvider>,
  );
}

describe("InvoicesIndexContainer", () => {
  beforeAll(async () => {
    await i18next.init({ lng: "en" });
    i18next.addResourceBundle("en", "billing", en, true, true);
  });

  beforeEach(() => {
    inertia.delete.mockClear();
  });

  it("offers the new-invoice link when the viewer may create", () => {
    renderContainer(false, true);

    expect(screen.getByTestId("billing.invoices.index.new.link")).toHaveAttribute(
      "href",
      "/en/billing/invoices/new",
    );
  });

  it("hides the new-invoice link when the viewer may not create", () => {
    renderContainer();

    expect(screen.queryByTestId("billing.invoices.index.new.link")).not.toBeInTheDocument();
  });

  it("deletes the confirmed row with the current form token and closes the dialog", async () => {
    renderContainer();

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.inv_1.delete"));

    expect(inertia.delete).not.toHaveBeenCalled();
    expect(screen.getByTestId("billing.invoices.delete.confirm")).toHaveTextContent(
      "Invoice INV-1000 will be deleted. This cannot be undone.",
    );

    await userEvent.click(screen.getByTestId("billing.invoices.delete.confirm.confirm"));

    expect(inertia.delete).toHaveBeenCalledWith("/en/billing/invoices/inv_1", {
      data: { token: "token" },
      preserveScroll: true,
    });
    expect(screen.queryByTestId("billing.invoices.delete.confirm.confirm")).not.toBeInTheDocument();
  });

  it("sends nothing when the viewer cancels the confirmation", async () => {
    renderContainer();

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.inv_1.delete"));
    await userEvent.click(screen.getByTestId("billing.invoices.delete.confirm.cancel"));

    expect(inertia.delete).not.toHaveBeenCalled();
    expect(screen.queryByTestId("billing.invoices.delete.confirm.confirm")).not.toBeInTheDocument();
  });

  it("offers no delete control when the policy refuses the delete", () => {
    renderContainer(false);

    expect(screen.queryByTestId("billing.invoices.index.row.inv_1.delete")).not.toBeInTheDocument();
  });
});
