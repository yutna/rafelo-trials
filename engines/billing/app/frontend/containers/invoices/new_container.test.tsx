import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({ post: vi.fn(), patch: vi.fn(), transform: vi.fn() }));

vi.mock("@inertiajs/react", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
  useForm: (data: Record<string, string>) => ({
    data,
    errors: {},
    processing: false,
    setData: vi.fn(),
    transform: (callback: (values: Record<string, string>) => Record<string, unknown>) => {
      inertia.transform(callback(data));
    },
    post: inertia.post,
    patch: inertia.patch,
  }),
}));

import { InvoicesNewContainer } from "./new_container";

describe("InvoicesNewContainer", () => {
  beforeEach(() => {
    inertia.post.mockClear();
    inertia.patch.mockClear();
    inertia.transform.mockClear();
  });

  function container(errors: Record<string, string>) {
    return (
      <InvoicesNewContainer
        createHref="/billing/invoices"
        indexHref="/billing/invoices"
        meta={{ formToken: "token" }}
        errors={errors}
      />
    );
  }

  function submit() {
    fireEvent.submit(screen.getByTestId("billing.invoices.new.submit").closest("form")!);
  }

  it("posts the form to the create path with the form token", () => {
    render(container({}));
    submit();

    expect(inertia.transform).toHaveBeenCalledWith({
      customerName: "",
      status: "open",
      total: "",
      token: "token",
    });
    expect(inertia.post).toHaveBeenCalledWith("/billing/invoices", expect.any(Object));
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
