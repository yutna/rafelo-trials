import "@testing-library/jest-dom/vitest";
import en from "@billing/locales/en.json";
import th from "@billing/locales/th.json";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import i18next from "i18next";
import { beforeAll, describe, expect, it } from "vitest";

import { InvoicesIndexContainer } from "./index_container";

beforeAll(async () => {
  await i18next.init({
    lng: "en",
    fallbackLng: "en",
    resources: {
      en: { billing: en },
      th: { billing: th },
    },
  });
});

function renderEmpty(locale: "en" | "th") {
  return render(
    <I18nProvider locale={locale} timeZone="UTC">
      <InvoicesIndexContainer
        items={[]}
        indexHref={`/${locale}/billing/invoices`}
        pagination={null}
      />
    </I18nProvider>,
  );
}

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
});
