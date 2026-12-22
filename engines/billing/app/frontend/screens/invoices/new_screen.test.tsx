import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen, waitFor } from "@testing-library/react";
import i18next from "i18next";
import { beforeAll, describe, expect, it, vi } from "vitest";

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
  useForm: (data: Record<string, string>) => ({
    data: { customerName: "Ada", status: "paid", total: "125000", ...data },
    errors: {},
    processing: false,
    setData: vi.fn(),
    transform: () => undefined,
    post: vi.fn(),
  }),
}));

import { InvoicesNewScreen } from "./new_screen";

beforeAll(async () => {
  await i18next.init({
    lng: "en",
    resources: {
      en: {
        billing: {
          invoices: {
            back: "Back to invoices",
            customer: "Customer name",
            form: {
              errors: {
                blank: "can't be blank",
                invalid: "is not valid",
                too_long: "is too long",
              },
            },
            new: "New invoice",
            save: "Save",
            status: "Status",
            statuses: { cancelled: "Cancelled", open: "Open", paid: "Paid" },
            total: "Total",
            total_hint: "Whole number of minor units (THB)",
          },
        },
      },
    },
  });
});

function screenElement(errors: Record<string, string>) {
  return (
    <I18nProvider locale="en" timeZone="UTC">
      <InvoicesNewScreen
        createHref="/en/billing/invoices"
        indexHref="/en/billing/invoices"
        meta={{ formToken: "token" }}
        errors={errors}
      />
    </I18nProvider>
  );
}

describe("InvoicesNewScreen", () => {
  it("renders the invoice form fields", async () => {
    render(screenElement({}));

    expect(screen.getByTestId("billing.invoices.new.title")).toBeInTheDocument();
    expect(await screen.findByTestId("billing.invoices.form.customer")).toBeInTheDocument();
    expect(screen.getByTestId("billing.invoices.form.status")).toBeInTheDocument();
    expect(screen.getByTestId("billing.invoices.form.total")).toBeInTheDocument();
  });

  it("focuses the first invalid field when the server 303 renders errors", async () => {
    render(screenElement({ customerName: "can't be blank" }));

    await waitFor(() =>
      expect(screen.getByTestId("billing.invoices.form.customer")).toHaveFocus(),
    );
    expect(screen.getByTestId("billing.invoices.form.customer.error")).toHaveTextContent(
      "can't be blank",
    );
  });
});
