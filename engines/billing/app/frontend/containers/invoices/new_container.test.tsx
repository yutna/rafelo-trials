import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@design_system/i18n_provider";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import i18next from "i18next";
import { beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({
  post: vi.fn(),
  setData: vi.fn(),
  transform: vi.fn(),
  processing: false,
}));

vi.mock("@inertiajs/react", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
  useForm: (data: Record<string, string>) => ({
    data,
    errors: {},
    processing: inertia.processing,
    setData: inertia.setData,
    transform: (callback: (values: Record<string, string>) => Record<string, unknown>) => {
      inertia.transform(callback(data));
    },
    post: (_url: string, options?: { onError?: (errors: Record<string, string>) => void }) => {
      inertia.post(_url, options);
    },
  }),
}));

import { InvoicesNewContainer } from "./new_container";

async function initBilling() {
  await i18next.init({
    lng: "en",
    ns: ["billing"],
    defaultNS: "billing",
    resources: {
      en: {
        billing: {
          invoices: {
            new: "New invoice",
            create: "Create",
            back: "Back",
            customer: "Customer",
            status: "Status",
            total: "Total",
            statuses: { open: "Open", paid: "Paid", cancelled: "Cancelled" },
          },
        },
      },
    },
  });
}

function containerElement(errors: Record<string, string> = {}) {
  return (
    <I18nProvider locale="en" timeZone="UTC">
      <InvoicesNewContainer
        createHref="/en/billing/invoices"
        indexHref="/en/billing/invoices"
        meta={{ formToken: "token" }}
        errors={errors}
      />
    </I18nProvider>
  );
}

function submit() {
  fireEvent.submit(screen.getByTestId("billing.invoices.new.submit").closest("form")!);
}

describe("InvoicesNewContainer", () => {
  beforeEach(async () => {
    inertia.post.mockClear();
    inertia.setData.mockClear();
    inertia.transform.mockClear();
  });

  it("posts the form data and form token to the create action", async () => {
    await initBilling();
    render(containerElement());

    submit();

    expect(inertia.transform).toHaveBeenCalledWith({
      customerName: "",
      status: "open",
      total: "",
      token: "token",
    });
    expect(inertia.post).toHaveBeenCalledWith(
      "/en/billing/invoices",
      expect.objectContaining({ onError: expect.any(Function) }),
    );
  });

  it("focuses the first invalid field when the server 303 renders errors", async () => {
    await initBilling();
    const view = render(containerElement());
    submit();

    view.rerender(containerElement({ customerName: "can't be blank" }));

    await waitFor(() => expect(screen.getByTestId("billing.invoices.form.customer")).toHaveFocus());
    expect(screen.getByTestId("billing.invoices.form.customer.error")).toHaveTextContent(
      "can't be blank",
    );
  });

  it("focuses the error summary when only a base error is set", async () => {
    await initBilling();
    const view = render(containerElement());
    submit();

    view.rerender(containerElement({ base: "The record changed since you opened it." }));

    await waitFor(() =>
      expect(screen.getByTestId("billing.invoices.form.base-error")).toHaveFocus(),
    );
  });
});
