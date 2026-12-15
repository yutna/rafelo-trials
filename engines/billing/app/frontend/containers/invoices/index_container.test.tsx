import "@testing-library/jest-dom/vitest";
import en from "@billing/locales/en.json";
import th from "@billing/locales/th.json";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import i18next from "i18next";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@inertiajs/react", () => ({
  Link: ({
    href,
    children,
    "data-testid": testId,
  }: {
    href: string;
    children: React.ReactNode;
    "data-testid"?: string;
  }) => (
    <a href={href} data-testid={testId}>
      {children}
    </a>
  ),
  router: { get: vi.fn() },
}));

import { InvoicesIndexContainer } from "./index_container";

beforeAll(async () => {
  if (!i18next.isInitialized) {
    await i18next.init({
      lng: "en",
      fallbackLng: "en",
      resources: {
        en: { billing: en },
        th: { billing: th },
      },
    });
  }
  i18next.addResourceBundle("en", "billing", en, true, true);
  i18next.addResourceBundle("th", "billing", th, true, true);
});

beforeEach(async () => {
  await i18next.changeLanguage("en");
});

function renderEmpty(locale: "en" | "th") {
  return render(
    <I18nProvider locale={locale} timeZone="UTC">
      <InvoicesIndexContainer
        items={[]}
        indexHref={`/${locale}/billing/invoices`}
        newInvoiceHref={`/${locale}/billing/invoices/new`}
        pagination={null}
        can={{ "invoice.create": { allowed: false, reason: "forbidden" } }}
      />
    </I18nProvider>,
  );
}

const linkProps = {
  items: [],
  indexHref: "/en/billing/invoices",
  newInvoiceHref: "/en/billing/invoices/new",
  pagination: null,
  can: { "invoice.create": { allowed: true, reason: null } },
};

describe("InvoicesIndexContainer", () => {
  it("shows the English empty message when there are no invoices", async () => {
    await i18next.changeLanguage("en");
    renderEmpty("en");

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });

  it("shows the Thai empty message when there are no invoices", async () => {
    await i18next.changeLanguage("th");
    renderEmpty("th");

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent("ยังไม่มีใบแจ้งหนี้");
  });

  it("shows the new invoice link when the viewer may create invoices", () => {
    render(<InvoicesIndexContainer {...linkProps} />);

    expect(screen.getByTestId("billing.invoices.index.new")).toHaveTextContent("New invoice");
    expect(screen.getByTestId("billing.invoices.index.new.link")).toHaveAttribute(
      "href",
      "/en/billing/invoices/new",
    );
  });

  it("hides the new invoice link when the viewer may not create invoices", () => {
    render(
      <InvoicesIndexContainer
        {...linkProps}
        can={{ "invoice.create": { allowed: false, reason: "forbidden" } }}
      />,
    );

    expect(screen.queryByTestId("billing.invoices.index.new")).not.toBeInTheDocument();
  });
});
