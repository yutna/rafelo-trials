import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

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
  router: { get: vi.fn() },
}));

import { InvoicesIndexContainer } from "./index_container";

function container(allowed: boolean) {
  return (
    <I18nProvider locale="en" timeZone="UTC">
      <InvoicesIndexContainer
        items={[]}
        indexHref="/en/billing/invoices"
        newHref="/en/billing/invoices/new"
        pagination={null}
        can={{ "invoice.create": { allowed, reason: allowed ? null : "forbidden" } }}
        meta={{ formToken: "token-1" }}
      />
    </I18nProvider>
  );
}

describe("InvoicesIndexContainer", () => {
  it("offers the new invoice link when the create capability allows it", async () => {
    render(container(true));

    const link = await screen.findByTestId("billing.invoices.index.new.link");
    expect(link).toHaveAttribute("href", "/en/billing/invoices/new");
  });

  it("hides the new invoice link when the create capability is denied", async () => {
    render(container(false));

    await screen.findByTestId("billing.invoices.index.title");
    expect(screen.queryByTestId("billing.invoices.index.new.link")).not.toBeInTheDocument();
  });
});
