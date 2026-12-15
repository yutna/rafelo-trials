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
  useForm: (data: Record<string, string>) => ({
    data,
    errors: {},
    processing: false,
    setData: vi.fn(),
    transform: vi.fn(),
    delete: vi.fn(),
  }),
}));

import { InvoicesIndexContainer } from "./index_container";

beforeAll(async () => {
  if (!i18next.isInitialized) {
    await i18next.init({
      lng: "en",
      fallbackLng: "en",
      resources: { en: { billing: en }, th: { billing: th } },
    });
  }
  i18next.addResourceBundle("en", "billing", en, true, true);
  i18next.addResourceBundle("th", "billing", th, true, true);
});

beforeEach(async () => {
  await i18next.changeLanguage("en");
});

const baseProps = {
  items: [],
  indexHref: "/en/billing/invoices",
  newInvoiceHref: "/en/billing/invoices/new",
  pagination: null,
  meta: { formToken: "token" },
  errors: {},
};

function renderContainer(allowed: boolean) {
  return render(
    <I18nProvider locale="en" timeZone="UTC">
      <InvoicesIndexContainer
        {...baseProps}
        can={{
          "invoice.create": { allowed, reason: allowed ? null : "forbidden" },
          "invoice.delete": { allowed: false, reason: "forbidden" },
        }}
      />
    </I18nProvider>,
  );
}

describe("InvoicesIndexContainer", () => {
  it("offers the new invoice link when the viewer may create invoices", () => {
    renderContainer(true);

    expect(screen.getByTestId("billing.invoices.index.new")).toHaveTextContent("New invoice");
    expect(screen.getByTestId("billing.invoices.index.new.link")).toHaveAttribute(
      "href",
      "/en/billing/invoices/new",
    );
  });

  it("hides the new invoice link when the viewer may not create invoices", () => {
    renderContainer(false);

    expect(screen.queryByTestId("billing.invoices.index.new")).not.toBeInTheDocument();
    expect(screen.queryByTestId("billing.invoices.index.new.link")).not.toBeInTheDocument();
  });
});
