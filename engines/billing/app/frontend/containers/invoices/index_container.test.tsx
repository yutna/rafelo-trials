import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import i18next from "i18next";
import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@inertiajs/react", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} data-inertia="true" {...props}>
      {children}
    </a>
  ),
}));

import { InvoicesIndexContainer } from "./index_container";

beforeAll(async () => {
  await i18next.init({
    lng: "en",
    resources: {
      en: {
        billing: {
          invoices: {
            title: "Invoices",
            add: "Add invoice",
            empty: "No invoices yet.",
            number: "Invoice number",
            customer: "Customer",
            status: "Status",
            total: "Total",
            issued_on: "Issue date",
            pagination: "Invoice pagination",
            previous: "Previous",
            next: "Next",
            statuses: { draft: "Draft" },
          },
        },
      },
    },
  });
});

function renderContainer(allowed: boolean) {
  render(
    <InvoicesIndexContainer
      items={[]}
      newHref="/en/billing/invoices/new"
      previousHref={null}
      nextHref={null}
      can={{ "invoice.create": { allowed, reason: null } }}
    />,
  );
}

describe("InvoicesIndexContainer", () => {
  it("links to the new invoice page when the create grant allows it", () => {
    renderContainer(true);

    expect(screen.getByTestId("billing.invoices.index.new.link")).toHaveAttribute(
      "href",
      "/en/billing/invoices/new",
    );
  });

  it("hides the new invoice link when the create grant does not allow it", () => {
    renderContainer(false);

    expect(screen.queryByTestId("billing.invoices.index.new.link")).toBeNull();
  });
});
