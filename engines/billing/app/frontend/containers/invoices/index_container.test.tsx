import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({ delete: vi.fn(), get: vi.fn() }));

vi.mock("@inertiajs/react", () => ({
  router: inertia,
  Link: ({ href, children, ...props }: { href: string } & React.ComponentProps<"a">) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import { InvoicesIndexContainer } from "./index_container";

const item = {
  id: "inv-1",
  number: "INV-1000",
  customerName: "Ada",
  customerEmail: "customer.1@example.test",
  status: "draft" as const,
  total: { minor: 125000, currency: "THB", exponent: 2 },
  issuedOn: "2026-11-12",
  deleteHref: "/en/billing/invoices/inv-1",
};

function renderContainer(canAllowed = true, createAllowed = false) {
  return render(
    <InvoicesIndexContainer
      items={[item]}
      indexHref="/en/billing/invoices"
      newHref="/en/billing/invoices/new"
      pagination={null}
      can={{
        "invoice.delete": { allowed: canAllowed, reason: canAllowed ? null : "forbidden" },
        "invoice.create": { allowed: createAllowed, reason: createAllowed ? null : "forbidden" },
      }}
      meta={{ formToken: "token" }}
    />,
  );
}

describe("InvoicesIndexContainer", () => {
  beforeEach(() => {
    inertia.delete.mockClear();
    inertia.get.mockClear();
  });

  it("asks for confirmation before deleting and sends the form token on confirm", async () => {
    renderContainer();

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.inv-1.delete"));

    expect(screen.getByTestId("billing.invoices.index.confirm")).toBeInTheDocument();
    expect(inertia.delete).not.toHaveBeenCalled();

    await userEvent.click(screen.getByTestId("billing.invoices.index.confirm.confirm"));

    expect(inertia.delete).toHaveBeenCalledWith(
      "/en/billing/invoices/inv-1",
      expect.objectContaining({
        data: { token: "token" },
        preserveScroll: true,
      }),
    );
  });

  it("sends no request when the confirmation is cancelled", async () => {
    renderContainer();

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.inv-1.delete"));
    await userEvent.click(screen.getByTestId("billing.invoices.index.confirm.cancel"));

    expect(inertia.delete).not.toHaveBeenCalled();
    expect(screen.queryByTestId("billing.invoices.index.confirm")).not.toBeInTheDocument();
  });

  it("hides the delete control when the viewer cannot delete invoices", () => {
    renderContainer(false);

    expect(screen.queryByTestId("billing.invoices.index.row.inv-1.delete")).not.toBeInTheDocument();
  });

  it("offers the add-invoice link when invoice.create is allowed", () => {
    renderContainer(false, true);

    expect(screen.getByTestId("billing.invoices.index.new.link")).toHaveAttribute(
      "href",
      "/en/billing/invoices/new",
    );
  });

  it("hides the add-invoice link when invoice.create is not allowed", () => {
    renderContainer(true, false);

    expect(screen.queryByTestId("billing.invoices.index.new.link")).not.toBeInTheDocument();
  });
});
