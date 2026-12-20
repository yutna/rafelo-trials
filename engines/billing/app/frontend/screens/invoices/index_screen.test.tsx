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
  router: { delete: inertia.delete, get: inertia.get },
}));

import { InvoicesIndexScreen } from "./index_screen";

const invoice = {
  id: "inv-1",
  number: "INV-1000",
  customerName: "Ada",
  status: "draft",
  total: { minor: 125000, currency: "THB", exponent: 2 },
  issuedOn: "2026-01-01",
  deleteHref: "/en/billing/invoices/inv-1",
};

function screenElement(allowed: boolean) {
  return (
    <I18nProvider locale="en" timeZone="UTC">
      <InvoicesIndexScreen
        items={[invoice]}
        indexHref="/en/billing/invoices"
        pagination={null}
        can={{ "invoice.delete": { allowed, reason: allowed ? null : "forbidden" } }}
        meta={{ formToken: "token-1" }}
      />
    </I18nProvider>
  );
}

describe("InvoicesIndexScreen", () => {
  beforeEach(() => {
    inertia.delete.mockClear();
    inertia.get.mockClear();
  });

  it("confirms before deleting and sends the form token", async () => {
    render(screenElement(true));

    await userEvent.click(await screen.findByTestId("billing.invoices.index.delete.inv-1"));

    expect(screen.getByTestId("billing.invoices.index.delete.dialog")).toBeVisible();
    expect(inertia.delete).not.toHaveBeenCalled();

    await userEvent.click(screen.getByTestId("billing.invoices.index.delete.dialog.cancel"));

    expect(screen.queryByTestId("billing.invoices.index.delete.dialog")).not.toBeInTheDocument();
    expect(inertia.delete).not.toHaveBeenCalled();

    await userEvent.click(screen.getByTestId("billing.invoices.index.delete.inv-1"));
    await userEvent.click(screen.getByTestId("billing.invoices.index.delete.dialog.confirm"));

    expect(inertia.delete).toHaveBeenCalledWith("/en/billing/invoices/inv-1", {
      data: { token: "token-1" },
      preserveScroll: true,
      onFinish: expect.any(Function),
    });

    await userEvent.click(screen.getByTestId("billing.invoices.index.delete.dialog.confirm"));
    expect(inertia.delete).toHaveBeenCalledTimes(1);
  });

  it("hides the delete control when the capability is not allowed", async () => {
    render(screenElement(false));

    await screen.findByTestId("billing.invoices.index.table");

    expect(screen.queryByTestId("billing.invoices.index.delete.inv-1")).not.toBeInTheDocument();
    expect(screen.queryByTestId("billing.invoices.index.delete.dialog")).not.toBeInTheDocument();
  });
});
