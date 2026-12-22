import "@testing-library/jest-dom/vitest";
import en from "@billing/locales/en.json";
import th from "@billing/locales/th.json";
import { I18nProvider } from "@design_system/i18n_provider";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import i18next from "i18next";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({
  delete: vi.fn(),
  transform: vi.fn(),
  processing: false,
  get: vi.fn(),
}));

vi.mock("@inertiajs/react", () => ({
  Link: ({
    href,
    children,
    ...props
  }: { href: string; children: React.ReactNode } & Record<string, unknown>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
  router: { delete: inertia.delete, get: inertia.get },
  useForm: (data: { token: string }) => ({
    data,
    errors: {},
    processing: inertia.processing,
    transform: inertia.transform,
    delete: inertia.delete,
  }),
}));

import { InvoicesIndexContainer } from "./index_container";

const invoice = {
  id: "inv-1",
  number: "INV-1000",
  customerName: "Ada",
  customerEmail: "ada@example.com",
  status: "draft",
  total: { minor: 125000, currency: "THB", exponent: 2 },
  issuedOn: "2026-01-01",
  deleteHref: "/en/billing/invoices/inv-1?page=2&per_page=10",
};

beforeAll(async () => {
  if (!i18next.isInitialized) {
    await i18next.init({
      lng: "en",
      fallbackLng: "en",
      ns: ["billing"],
      defaultNS: "billing",
      resources: { en: { billing: en }, th: { billing: th } },
      interpolation: { escapeValue: false },
    });
  } else {
    i18next.addResourceBundle("en", "billing", en, true, true);
    i18next.addResourceBundle("th", "billing", th, true, true);
  }
  await i18next.changeLanguage("en");
});

beforeEach(() => {
  inertia.processing = false;
  inertia.delete.mockClear();
  inertia.transform.mockClear();
  inertia.get.mockClear();
});

function container({
  canCreate = false,
  canDelete = false,
  formToken = "token-1",
  errors = {} as Record<string, string>,
} = {}) {
  return (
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
          "invoice.delete": {
            allowed: canDelete,
            reason: canDelete ? null : "forbidden",
          },
        }}
        meta={{ formToken }}
        errors={errors}
      />
    </I18nProvider>
  );
}

describe("InvoicesIndexContainer", () => {
  it("offers the new invoice link when the create capability allows it", async () => {
    render(container({ canCreate: true }));

    const link = await screen.findByTestId("billing.invoices.index.new.link");
    expect(link).toHaveAttribute("href", "/en/billing/invoices/new");
  });

  it("hides the new invoice link when the create capability is denied", async () => {
    render(container({ canCreate: false }));

    await screen.findByTestId("billing.invoices.index.title");
    expect(screen.queryByTestId("billing.invoices.index.new.link")).not.toBeInTheDocument();
  });

  it("hides the delete control when the capability is not allowed", async () => {
    render(container());

    await screen.findByTestId("billing.invoices.index.table");
    expect(screen.queryByTestId("billing.invoices.index.delete.inv-1")).not.toBeInTheDocument();
    expect(screen.queryByTestId("billing.invoices.index.delete.dialog")).not.toBeInTheDocument();
  });

  it("asks for confirmation naming the invoice and cancel sends no request", async () => {
    render(container({ canDelete: true }));

    await userEvent.click(await screen.findByTestId("billing.invoices.index.delete.inv-1"));

    const dialog = screen.getByTestId("billing.invoices.index.delete.dialog");
    expect(dialog).toBeVisible();
    expect(dialog).toHaveTextContent("Delete invoice?");
    expect(dialog).toHaveTextContent("Delete invoice INV-1000? This cannot be undone.");
    expect(inertia.delete).not.toHaveBeenCalled();

    await userEvent.click(screen.getByTestId("billing.invoices.index.delete.dialog.cancel"));

    expect(screen.queryByTestId("billing.invoices.index.delete.dialog")).not.toBeInTheDocument();
    expect(inertia.delete).not.toHaveBeenCalled();
  });

  it("confirms with one DELETE carrying the current token and closes when finished", async () => {
    const view = render(container({ canDelete: true, formToken: "old-token" }));

    await userEvent.click(await screen.findByTestId("billing.invoices.index.delete.inv-1"));
    await userEvent.click(screen.getByTestId("billing.invoices.index.delete.dialog.confirm"));

    expect(inertia.transform).toHaveBeenCalledTimes(1);
    const transform = inertia.transform.mock.calls[0][0] as (data: { token: string }) => {
      token: string;
    };
    expect(transform({ token: "stale-token" })).toEqual({ token: "old-token" });
    expect(inertia.delete).toHaveBeenCalledTimes(1);
    expect(inertia.delete).toHaveBeenCalledWith(
      invoice.deleteHref,
      expect.objectContaining({ preserveScroll: true, onFinish: expect.any(Function) }),
    );

    const options = inertia.delete.mock.calls[0][1] as { onFinish?: () => void };
    act(() => options.onFinish?.());
    expect(screen.queryByTestId("billing.invoices.index.delete.dialog")).not.toBeInTheDocument();

    view.rerender(container({ canDelete: true, formToken: "new-token" }));
    await userEvent.click(await screen.findByTestId("billing.invoices.index.delete.inv-1"));
    await userEvent.click(screen.getByTestId("billing.invoices.index.delete.dialog.confirm"));

    const nextTransform = inertia.transform.mock.calls[1][0] as (data: { token: string }) => {
      token: string;
    };
    expect(nextTransform({ token: "stale-token" })).toEqual({ token: "new-token" });
  });

  it("renders a translated base error after a rejected delete", async () => {
    render(
      container({ canDelete: true, errors: { base: "The record changed since you opened it." } }),
    );

    await screen.findByTestId("billing.invoices.index.table");
    expect(screen.getByTestId("billing.invoices.index.base_error")).toHaveTextContent(
      "The record changed since you opened it.",
    );
  });
});
