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
        newHref={`/${locale}/billing/invoices/new`}
        pagination={null}
        query={{ page: 1, perPage: 25, sort: null, direction: "asc", filters: {} }}
        can={{
          "invoice.create": { allowed: false, reason: null },
          "invoice.delete": { allowed: false, reason: null },
        }}
        meta={{ formToken: "token" }}
        errors={{}}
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

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });

  it("shows the Thai empty message from the catalog", async () => {
    await renderEmptyScreen("th");

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent("ยังไม่มีใบแจ้งหนี้");
  });
});
