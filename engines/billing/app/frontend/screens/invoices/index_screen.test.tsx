import "@testing-library/jest-dom/vitest";
import en from "@billing/locales/en.json";
import th from "@billing/locales/th.json";
import { InvoicesIndexScreen } from "@billing/screens/invoices/index_screen";
import { render, screen } from "@testing-library/react";
import i18next from "i18next";
import { beforeAll, describe, expect, it } from "vitest";

const emptyProps = {
  items: [],
  indexHref: "/en/billing/invoices",
  newInvoiceHref: "/en/billing/invoices/new",
  pagination: null,
  query: { page: 1, perPage: 25, sort: null, direction: "asc", filters: {} },
  meta: { formToken: "token" },
  errors: {},
  can: {
    "invoice.create": { allowed: false, reason: "forbidden" },
    "invoice.delete": { allowed: false, reason: "forbidden" },
  },
};

async function renderEmptyScreen(locale: "en" | "th") {
  await i18next.changeLanguage(locale);
  render(<InvoicesIndexScreen {...emptyProps} />);
}

describe("InvoicesIndexScreen", () => {
  beforeAll(async () => {
    await i18next.init({
      lng: "en",
      fallbackLng: "en",
      interpolation: { escapeValue: false },
      resources: { en: { billing: en }, th: { billing: th } },
    });
  });

  it("shows the English empty message from the catalog", async () => {
    await renderEmptyScreen("en");

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });

  it("shows the Thai empty message from the catalog", async () => {
    await renderEmptyScreen("th");

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "ยังไม่มีใบแจ้งหนี้",
    );
  });
});
