import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@inertiajs/react", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
  router: { get: vi.fn() },
}));

import { InvoicesIndexContainer } from "./index_container";

function container(allowed: boolean) {
  return (
    <InvoicesIndexContainer
      items={[]}
      indexHref="/en/billing/invoices"
      newInvoiceHref="/en/billing/invoices/new"
      pagination={null}
      can={{ "invoice.create": { allowed, reason: allowed ? null : "forbidden" } }}
    />
  );
}

describe("InvoicesIndexContainer", () => {
  it("offers the new invoice link when the viewer may create invoices", async () => {
    render(container(true));

    await screen.findByTestId("billing.invoices.index.table");
    const link = screen.getByTestId("billing.invoices.index.new.link");
    expect(link).toHaveAttribute("href", "/en/billing/invoices/new");
    expect(screen.getByTestId("billing.invoices.index.new")).toBeInTheDocument();
  });

  it("hides the new invoice link when the viewer may not create invoices", async () => {
    render(container(false));

    await screen.findByTestId("billing.invoices.index.table");
    expect(screen.queryByTestId("billing.invoices.index.new.link")).toBeNull();
  });
});
