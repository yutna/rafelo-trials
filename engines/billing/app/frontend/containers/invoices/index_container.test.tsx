import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import i18next from "i18next";
import { beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock("@inertiajs/react", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
  router: { get: inertia.get },
}));

import { InvoicesIndexContainer } from "./index_container";

const invoice = {
  id: "inv-1",
  number: "INV-1000",
  customerName: "Ada",
  customerEmail: "ada@example.com",
  status: "open",
  total: { minor: 125000, currency: "THB", exponent: 2 },
  issuedOn: "2026-01-01",
};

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
            number: "Invoice number",
            customer: "Customer",
            status: "Status",
            total: "Total",
            issued_on: "Issued on",
            statuses: { open: "Open", paid: "Paid", cancelled: "Cancelled" },
          },
        },
      },
    },
  });
}

function renderContainer(canCreate: boolean) {
  return render(
    <I18nProvider locale="en" timeZone="UTC">
      <InvoicesIndexContainer
        items={[invoice]}
        indexHref="/en/billing/invoices"
        newHref="/en/billing/invoices/new"
        pagination={null}
        can={{
          "invoice.create": {
            allowed: canCreate,
            reason: canCreate ? null : "forbidden",
          },
        }}
      />
    </I18nProvider>,
  );
}

describe("InvoicesIndexContainer", () => {
  beforeEach(async () => {
    await initBilling();
  });

  it("links to the new invoice page when invoice.create is allowed", () => {
    renderContainer(true);

    expect(screen.getByTestId("billing.invoices.index.new.link")).toHaveAttribute(
      "href",
      "/en/billing/invoices/new",
    );
  });

  it("hides the new invoice link when invoice.create is not allowed", () => {
    renderContainer(false);

    expect(screen.queryByTestId("billing.invoices.index.new.link")).toBeNull();
  });
});
