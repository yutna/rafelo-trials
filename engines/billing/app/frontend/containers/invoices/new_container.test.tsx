import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import i18next from "i18next";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({
  post: vi.fn(),
  transform: vi.fn(),
  setData: vi.fn(),
  values: null as Record<string, string> | null,
}));

vi.mock("@inertiajs/react", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
  useForm: (initial: Record<string, string>) => ({
    data: inertia.values ?? initial,
    errors: {},
    processing: false,
    setData: inertia.setData,
    transform: (callback: (values: Record<string, string>) => Record<string, unknown>) => {
      inertia.transform(callback(inertia.values ?? initial));
    },
    post: (url: string, options?: unknown) => inertia.post(url, options),
  }),
}));

import { InvoicesNewContainer } from "./new_container";

const valid = { customerName: "Ada", status: "paid", total: "1250.50" };

function container(errors: Record<string, string> = {}) {
  return (
    <InvoicesNewContainer
      createHref="/en/billing/invoices"
      indexHref="/en/billing/invoices"
      currency={{ code: "THB", exponent: 2 }}
      meta={{ formToken: "token" }}
      errors={errors}
    />
  );
}

function submit() {
  fireEvent.submit(screen.getByTestId("billing.invoices.new.submit").closest("form")!);
}

describe("InvoicesNewContainer", () => {
  beforeAll(async () => {
    await i18next.init({
      lng: "en",
      resources: {
        en: {
          core: {
            errors: {
              fields: {
                blank: "can't be blank",
                too_long: "is too long",
                invalid: "is not valid",
                conflict: "The record changed since you opened it.",
              },
            },
          },
        },
      },
    });
  });

  beforeEach(() => {
    inertia.post.mockClear();
    inertia.transform.mockClear();
    inertia.setData.mockClear();
    inertia.values = null;
  });

  it("shows client validation errors next to the fields and does not post", async () => {
    inertia.values = { customerName: "", status: "open", total: "" };
    render(container());

    submit();

    expect(inertia.post).not.toHaveBeenCalled();
    expect(screen.getByTestId("billing.invoices.form.customer.error")).toHaveTextContent(
      "can't be blank",
    );
    expect(screen.getByTestId("billing.invoices.form.total.error")).toHaveTextContent(
      "can't be blank",
    );
    await waitFor(() => expect(screen.getByTestId("billing.invoices.form.customer")).toHaveFocus());
  });

  it("submits the trimmed payload with the current form token", () => {
    inertia.values = { customerName: " Ada ", status: "paid", total: " 1250.50 " };
    render(container());

    submit();

    expect(inertia.transform).toHaveBeenCalledWith({
      customerName: "Ada",
      status: "paid",
      total: "1250.50",
      token: "token",
    });
    expect(inertia.post).toHaveBeenCalledWith(
      "/en/billing/invoices",
      expect.objectContaining({ onError: expect.any(Function) }),
    );
  });

  it("focuses the first invalid field when the server 303 renders errors", async () => {
    inertia.values = valid;
    const view = render(container());
    submit();

    view.rerender(container({ customerName: "can't be blank" }));

    await waitFor(() => expect(screen.getByTestId("billing.invoices.form.customer")).toHaveFocus());
  });

  it("focuses the error summary when only the base error is set", async () => {
    inertia.values = valid;
    const view = render(container());
    submit();

    view.rerender(container({ base: "The record changed since you opened it." }));

    await waitFor(() =>
      expect(screen.getByTestId("billing.invoices.form.base-error")).toHaveFocus(),
    );
  });
});
