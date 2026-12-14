import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@inertiajs/react", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
  router: { delete: vi.fn(), get: vi.fn() },
}));

import { InvoicesIndexContainer } from "./index_container";

function container(allowed: boolean) {
  return (
    <InvoicesIndexContainer
      items={[]}
      indexHref="/en/billing/invoices"
      newHref="/en/billing/invoices/new"
      pagination={null}
      can={{ "invoice.create": { allowed, reason: allowed ? null : "forbidden" } }}
      meta={{ formToken: "token" }}
      errors={{}}
    />
  );
}

describe("InvoicesIndexContainer", () => {
  it("offers the new invoice link only when the viewer may create", () => {
    const view = render(container(true));

    expect(screen.getByTestId("billing.invoices.index.new.link")).toHaveAttribute(
      "href",
      "/en/billing/invoices/new",
    );

    view.rerender(container(false));

    expect(screen.queryByTestId("billing.invoices.index.new.link")).not.toBeInTheDocument();
  });
});
