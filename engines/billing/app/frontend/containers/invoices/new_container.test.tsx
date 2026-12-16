import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@design_system/i18n_provider";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import i18next from "i18next";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({
  post: vi.fn(),
  processing: false,
  setData: vi.fn(),
}));

vi.mock("@inertiajs/react", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
  useForm: (data: Record<string, string>) => ({
    data,
    errors: {},
    processing: inertia.processing,
    setData: inertia.setData,
    transform: () => undefined,
    post: (_url: string, options?: { onError?: (errors: Record<string, string>) => void }) => {
      inertia.post(_url, options);
    },
  }),
}));

import { InvoicesNewContainer } from "./new_container";

function container(errors: Record<string, string>) {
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

beforeAll(async () => {
  await i18next.init({
    lng: "en",
    resources: {
      en: {
        billing: {
          invoices: {
            new: "New invoice",
            create: "Create invoice",
            back: "Back to invoices",
            customer_name: "Customer name",
            status: "Status",
            total: "Total",
            statuses: { open: "Open", paid: "Paid", cancelled: "Cancelled" },
            errors: {
              customer_name_blank: "Please enter a customer name.",
              customer_name_too_long: "Customer name is too long.",
              status_invalid: "Choose a valid status.",
              total_blank: "Please enter a total.",
              total_invalid: "Enter a total such as 1200 or 1200.50.",
            },
          },
        },
      },
    },
  });
});

describe("InvoicesNewContainer", () => {
  beforeEach(() => {
    inertia.post.mockClear();
    inertia.setData.mockClear();
  });

  it("submits the form and focuses the first invalid field from the server 303", async () => {
    const view = render(container({}));
    submit();

    expect(inertia.post).toHaveBeenCalledWith(
      "/en/billing/invoices",
      expect.objectContaining({ onError: expect.any(Function) }),
    );
    view.rerender(container({ customerName: "can't be blank" }));
    await waitFor(() =>
      expect(screen.getByTestId("billing.invoices.form.customer_name")).toHaveFocus(),
    );
    expect(screen.getByTestId("billing.invoices.form.customer_name.error")).toHaveTextContent(
      "can't be blank",
    );
  });

  it("focuses the base error summary when the server 303 renders only a base error", async () => {
    const view = render(container({}));
    submit();
    view.rerender(container({ base: "The record changed since you opened it." }));
    await waitFor(() =>
      expect(screen.getByTestId("billing.invoices.form.base-error")).toHaveFocus(),
    );
  });

  it("shows client issues next to the fields after an empty submit", async () => {
    render(container({}));
    submit();
    await waitFor(() =>
      expect(screen.getByTestId("billing.invoices.form.customer_name")).toHaveFocus(),
    );
    expect(screen.getByTestId("billing.invoices.form.customer_name.error")).toBeInTheDocument();
    expect(screen.getByTestId("billing.invoices.form.total.error")).toBeInTheDocument();
  });
});
