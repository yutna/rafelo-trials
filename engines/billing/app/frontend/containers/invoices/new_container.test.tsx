import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({
  post: vi.fn(),
  transform: vi.fn(),
  processing: false,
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
  useForm: (data: Record<string, string>) => ({
    data,
    errors: {},
    processing: inertia.processing,
    setData: vi.fn(),
    transform: (callback: (values: Record<string, string>) => Record<string, unknown>) => {
      inertia.transform(callback(data));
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
        meta={{ formToken: "token" }}
        errors={errors}
      />
    </I18nProvider>
  );
}

function renderContainer(errors: Record<string, string> = {}) {
  return render(container(errors));
}

function submit() {
  screen.getByTestId("billing.invoices.new.submit").closest("form")!.requestSubmit();
}

describe("InvoicesNewContainer", () => {
  beforeEach(() => {
    inertia.post.mockClear();
    inertia.transform.mockClear();
    inertia.processing = false;
  });

  it("posts the entered invoice with the current form token", () => {
    renderContainer();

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

  it("ignores a submit while the form is processing", () => {
    inertia.processing = true;
    renderContainer();

    submit();

    expect(inertia.transform).not.toHaveBeenCalled();
    expect(inertia.post).not.toHaveBeenCalled();
  });

  it("focuses the first invalid field when the server 303 renders errors", async () => {
    const view = renderContainer();
    submit();

    view.rerender(
      container({
        customerName: "can't be blank",
        status: "is not valid",
        total: "is not valid",
      }),
    );

    await waitFor(() => expect(screen.getByTestId("billing.invoices.form.customer")).toHaveFocus());
    expect(screen.getByTestId("billing.invoices.form.status.error")).toHaveTextContent(
      "is not valid",
    );
    expect(screen.getByTestId("billing.invoices.form.total.error")).toHaveTextContent(
      "is not valid",
    );
  });

  it("focuses an invalid status select when only the status is wrong", async () => {
    const view = renderContainer();
    submit();

    view.rerender(container({ status: "is not valid" }));

    await waitFor(() => expect(screen.getByTestId("billing.invoices.form.status")).toHaveFocus());
  });

  it("focuses the error summary when only the base error is set", async () => {
    const view = renderContainer();
    submit();

    view.rerender(container({ base: "The invoice could not be saved." }));

    await waitFor(() =>
      expect(screen.getByTestId("billing.invoices.form.base-error")).toHaveFocus(),
    );
  });
});
