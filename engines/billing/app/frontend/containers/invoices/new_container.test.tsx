import "@testing-library/jest-dom/vitest";
import en from "@billing/locales/en.json";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import i18next from "i18next";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({
  post: vi.fn(),
  transform: vi.fn(),
  setData: vi.fn(),
  data: { customerName: "", status: "open", total: "" },
}));

vi.mock("@inertiajs/react", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
  useForm: () => ({
    data: inertia.data,
    errors: {},
    processing: false,
    setData: inertia.setData,
    transform: (callback: (values: typeof inertia.data) => unknown) => {
      inertia.transform(callback(inertia.data));
    },
    post: inertia.post,
  }),
}));

import { InvoicesNewContainer } from "./new_container";

beforeAll(async () => {
  if (!i18next.isInitialized) {
    await i18next.init({ lng: "en", resources: { en: { billing: en } } });
  }
  i18next.addResourceBundle("en", "billing", en, true, true);
  await i18next.changeLanguage("en");
});

describe("InvoicesNewContainer", () => {
  beforeEach(() => {
    inertia.post.mockClear();
    inertia.transform.mockClear();
    inertia.setData.mockClear();
    inertia.data = { customerName: "", status: "open", total: "" };
  });

  function container(errors: Record<string, string>) {
    return (
      <InvoicesNewContainer
        createHref="/en/billing/invoices"
        indexHref="/en/billing/invoices"
        meta={{ formToken: "token" }}
        errors={errors}
      />
    );
  }

  function submit() {
    fireEvent.submit(screen.getByTestId("billing.invoices.new.submit").closest("form")!);
  }

  it("shows client-side errors and focuses the first invalid field after an empty submit", async () => {
    render(container({}));
    submit();

    await waitFor(() => expect(screen.getByTestId("billing.invoices.form.customer")).toHaveFocus());
    expect(screen.getByTestId("billing.invoices.form.customer.error")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.form.total.error")).toBeVisible();
  });

  it("posts the create path with the form token and trimmed payload", () => {
    inertia.data = { customerName: "  Ada  ", status: "paid", total: "1250.00" };
    render(container({}));
    submit();

    expect(inertia.transform).toHaveBeenCalledWith({
      customerName: "Ada",
      status: "paid",
      total: "1250.00",
      token: "token",
    });
    expect(inertia.post).toHaveBeenCalledWith("/en/billing/invoices", expect.any(Object));
  });

  it("focuses the first invalid field when the server 303 renders errors", async () => {
    const view = render(container({}));
    submit();
    view.rerender(container({ customerName: "can't be blank" }));

    await waitFor(() => expect(screen.getByTestId("billing.invoices.form.customer")).toHaveFocus());
  });

  it("focuses the error summary when only the base error is set", async () => {
    const view = render(container({}));
    submit();
    view.rerender(container({ base: "The record changed since you opened it." }));

    await waitFor(() =>
      expect(screen.getByTestId("billing.invoices.form.base-error")).toHaveFocus(),
    );
  });
});
