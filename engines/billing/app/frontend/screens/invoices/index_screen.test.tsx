import "@testing-library/jest-dom/vitest";
import en from "@billing/locales/en.json";
import th from "@billing/locales/th.json";
import { InvoicesIndexScreen } from "@billing/screens/invoices/index_screen";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import i18next from "i18next";
import { beforeAll, describe, expect, it } from "vitest";

async function renderEmptyScreen(locale: "en" | "th") {
  await i18next.changeLanguage(locale);
  render(
    <I18nProvider locale={locale} timeZone={locale === "th" ? "Asia/Bangkok" : "UTC"}>
      <InvoicesIndexScreen
        items={[]}
        indexHref={`/${locale}/billing/invoices`}
        newInvoiceHref={`/${locale}/billing/invoices/new`}
        meta={{ formToken: "token" }}
        pagination={null}
        can={{}}
      />
    </I18nProvider>,
  );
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

    expect(await screen.findByTestId("billing.invoices.index.table.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });

  it("shows the Thai empty message from the catalog", async () => {
    await renderEmptyScreen("th");

    expect(await screen.findByTestId("billing.invoices.index.table.empty")).toHaveTextContent(
      "ยังไม่มีใบแจ้งหนี้",
    );
  });
});
