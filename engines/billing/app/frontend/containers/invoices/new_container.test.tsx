import "@testing-library/jest-dom/vitest";
import enCatalog from "@billing/locales/en.json";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import i18next from "i18next";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({
  post: vi.fn(),
  transform: vi.fn(),
  values: null as Record<string, string> | null,
}));

vi.mock("@inertiajs/react", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
  useForm: (data: Record<string, string>) => ({
    data: inertia.values ?? data,
    errors: {},
    processing: false,
    setData: vi.fn(),
    transform: (callback: (values: Record<string, string>) => Record<string, unknown>) => {
      inertia.transform(callback(inertia.values ?? data));
    },
    post: inertia.post,
  }),
}));

import { InvoicesNewContainer } from "./new_container";

function container(errors: Record<string, string>) {
  return (
    <InvoicesNewContainer
      createHref="/en/billing/invoices"
      indexHref="/en/billing/invoices"
      currency="THB"
      exponent={2}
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
      resources: { en: { billing: enCatalog } },
      interpolation: { escapeValue: false },
    });
  });

  beforeEach(() => {
    inertia.post.mockClear();
    inertia.transform.mockClear();
    inertia.values = null;
  });

  it("shows local errors next to the fields and does not post an invalid form", async () => {
    render(container({}));
    submit();

    expect(inertia.post).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.getByTestId("billing.invoices.form.customer_name")).toHaveFocus(),
    );
    expect(screen.getByTestId("billing.invoices.form.customer_name.error")).toHaveTextContent(
      "can't be blank",
    );
    expect(screen.getByTestId("billing.invoices.form.total.error")).toHaveTextContent(
      "can't be blank",
    );
  });

  it("posts a valid form with the form token", () => {
    inertia.values = { customerName: "Ada", status: "open", total: "120.50" };
    render(container({}));
    submit();

    expect(inertia.transform).toHaveBeenCalledWith({
      customerName: "Ada",
      status: "open",
      total: "120.50",
      token: "token",
    });
    expect(inertia.post).toHaveBeenCalledWith(
      "/en/billing/invoices",
      expect.objectContaining({ onError: expect.any(Function) }),
    );
  });

  it("focuses the first invalid field when the server 303 renders errors", async () => {
    inertia.values = { customerName: "Ada", status: "open", total: "120.50" };
    const view = render(container({}));
    submit();

    view.rerender(container({ customerName: "has already been taken" }));
    await waitFor(() =>
      expect(screen.getByTestId("billing.invoices.form.customer_name")).toHaveFocus(),
    );
    expect(screen.getByTestId("billing.invoices.form.customer_name.error")).toHaveTextContent(
      "has already been taken",
    );
  });

  it("focuses the error summary when only the base error is set", async () => {
    inertia.values = { customerName: "Ada", status: "open", total: "120.50" };
    const view = render(container({}));
    submit();

    view.rerender(container({ base: "The invoice changed since you opened it." }));
    await waitFor(() =>
      expect(screen.getByTestId("billing.invoices.form.base-error")).toHaveFocus(),
    );
  });
});
