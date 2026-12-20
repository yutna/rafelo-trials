import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@design_system/i18n_provider";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import i18next from "i18next";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({
  data: { customerName: "", status: "open", total: "" },
  errors: {} as Record<string, string>,
  post: vi.fn(),
  transform: vi.fn(),
}));

vi.mock("@inertiajs/react", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
  useForm: () => ({
    data: inertia.data,
    errors: inertia.errors,
    processing: false,
    setData: vi.fn(),
    transform: (callback: (values: Record<string, string>) => Record<string, unknown>) => {
      inertia.transform(callback(inertia.data));
    },
    post: inertia.post,
  }),
}));

import { InvoicesNewContainer } from "./new_container";

function container(errors: Record<string, string>) {
  return (
    <I18nProvider locale="en" timeZone="UTC">
      <InvoicesNewContainer
        createHref="/en/billing/invoices"
        indexHref="/en/billing/invoices"
        currency={{ code: "THB", exponent: 2 }}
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
  beforeAll(async () => {
    if (!i18next.isInitialized) {
      await i18next.init({
        lng: "en",
        ns: ["billing"],
        defaultNS: "billing",
        resources: {
          en: {
            billing: {
              invoices: {
                title: "Invoices",
                new: "New invoice",
                save: "Save",
                back: "Back",
                customer: "Customer name",
                status: "Status",
                total: "Total",
                statuses: { open: "Open", paid: "Paid", cancelled: "Cancelled" },
                form: {
                  errors: {
                    blank: "can't be blank",
                    too_long: "is too long",
                    invalid: "is not valid",
                  },
                },
              },
            },
          },
        },
      });
    }
  });

  beforeEach(() => {
    inertia.data = { customerName: "", status: "open", total: "" };
    inertia.errors = {};
    inertia.post.mockClear();
    inertia.transform.mockClear();
  });

  it("shows client validation errors next to the fields and does not post", async () => {
    render(container({}));
    submit();

    await waitFor(() => expect(screen.getByTestId("billing.invoices.form.customer")).toHaveFocus());
    expect(screen.getByTestId("billing.invoices.form.customer")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByTestId("billing.invoices.form.customer.error")).toHaveTextContent(
      "can't be blank",
    );
    expect(screen.getByTestId("billing.invoices.form.total.error")).toHaveTextContent(
      "can't be blank",
    );
    expect(inertia.post).not.toHaveBeenCalled();
  });

  it("focuses the first invalid field when the server 303 renders errors", async () => {
    inertia.data = { customerName: "Ada", status: "open", total: "1250.00" };
    const view = render(container({}));
    submit();

    view.rerender(container({ customerName: "can't be blank" }));

    await waitFor(() => expect(screen.getByTestId("billing.invoices.form.customer")).toHaveFocus());
  });

  it("focuses the error summary when only the base error is set", async () => {
    inertia.data = { customerName: "Ada", status: "open", total: "1250.00" };
    const view = render(container({}));
    submit();

    view.rerender(container({ base: "The record changed since you opened it." }));

    await waitFor(() =>
      expect(screen.getByTestId("billing.invoices.form.base-error")).toHaveFocus(),
    );
  });

  it("posts the payload with the form token", () => {
    inertia.data = { customerName: "Ada", status: "paid", total: "1250.00" };
    render(container({}));
    submit();

    expect(inertia.transform).toHaveBeenCalledWith({
      customerName: "Ada",
      status: "paid",
      total: "1250.00",
      token: "token",
    });
    expect(inertia.post).toHaveBeenCalledWith(
      "/en/billing/invoices",
      expect.objectContaining({ onError: expect.any(Function) }),
    );
  });
});
