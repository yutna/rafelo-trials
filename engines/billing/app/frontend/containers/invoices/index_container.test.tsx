import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import i18next from "i18next";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@inertiajs/react", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
  router: { get: vi.fn() },
}));

import { InvoicesIndexContainer } from "./index_container";

async function initBilling() {
  await i18next.init({
    lng: "en",
    ns: ["billing"],
    defaultNS: "billing",
    resources: {
      en: {
        billing: {
          invoices: {
            title: "Invoices",
            new: "New invoice",
            empty: "No invoices yet.",
            pagination: "Pagination",
            previous: "Previous",
            next: "Next",
          },
        },
      },
    },
  });
}

function can(allowed: boolean) {
  return {
    "invoice.create": { allowed, reason: allowed ? null : "forbidden" },
  };
}

describe("InvoicesIndexContainer", () => {
  beforeEach(async () => {
    await initBilling();
  });

  it("links to the new invoice page when invoice.create is allowed", () => {
    render(
      <I18nProvider locale="en" timeZone="UTC">
        <InvoicesIndexContainer
          items={[]}
          indexHref="/en/billing/invoices"
          newHref="/en/billing/invoices/new"
          pagination={null}
          can={can(true)}
        />
      </I18nProvider>,
    );

    expect(screen.getByTestId("billing.invoices.index.new.link")).toHaveAttribute(
      "href",
      "/en/billing/invoices/new",
    );
  });

  it("hides the new invoice link when invoice.create is not allowed", () => {
    render(
      <I18nProvider locale="en" timeZone="UTC">
        <InvoicesIndexContainer
          items={[]}
          indexHref="/en/billing/invoices"
          newHref="/en/billing/invoices/new"
          pagination={null}
          can={can(false)}
        />
      </I18nProvider>,
    );

    expect(screen.queryByTestId("billing.invoices.index.new.link")).not.toBeInTheDocument();
  });
});
