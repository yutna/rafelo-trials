import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@inertiajs/react", () => ({
  router: { get: vi.fn() },
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import { InvoicesIndexContainer } from "./index_container";

const props = {
  items: [],
  indexHref: "/en/billing/invoices",
  newInvoiceHref: "/en/billing/invoices/new",
  pagination: null,
};

function container(allowed: boolean) {
  return (
    <I18nProvider locale="en" timeZone="UTC">
      <InvoicesIndexContainer
        {...props}
        can={{ "invoice.create": { allowed, reason: allowed ? null : "forbidden" } }}
      />
    </I18nProvider>
  );
}

describe("InvoicesIndexContainer", () => {
  it("shows the new-invoice link only when the create capability allows it", () => {
    const view = render(container(false));
    expect(screen.queryByTestId("billing.invoices.index.new.link")).not.toBeInTheDocument();

    view.rerender(container(true));
    expect(screen.getByTestId("billing.invoices.index.new.link")).toHaveAttribute(
      "href",
      "/en/billing/invoices/new",
    );
  });
});
