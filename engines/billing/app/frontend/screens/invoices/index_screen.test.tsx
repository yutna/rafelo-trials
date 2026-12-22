import "@testing-library/jest-dom/vitest";
import en from "@billing/locales/en.json";
import th from "@billing/locales/th.json";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import i18next from "i18next";
import { beforeAll, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({
  delete: vi.fn(),
  transform: vi.fn(),
}));

vi.mock("@inertiajs/react", () => ({
  Link: () => null,
  router: { get: vi.fn() },
  useForm: (data: Record<string, string>) => ({
    data,
    errors: {},
    processing: false,
    transform: inertia.transform,
    delete: inertia.delete,
  }),
}));

import { InvoicesIndexScreen } from "@billing/screens/invoices/index_screen";

async function renderEmptyScreen(locale: "en" | "th") {
  await i18next.changeLanguage(locale);
  render(
    <I18nProvider locale={locale} timeZone={locale === "th" ? "Asia/Bangkok" : "UTC"}>
      <InvoicesIndexScreen
        items={[]}
        indexHref={`/${locale}/billing/invoices`}
        newHref={null}
        pagination={null}
        can={{
          "invoice.create": { allowed: false, reason: "forbidden" },
          "invoice.delete": { allowed: false, reason: "forbidden" },
        }}
        meta={{ formToken: "token-1" }}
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
      ns: ["billing"],
      defaultNS: "billing",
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
