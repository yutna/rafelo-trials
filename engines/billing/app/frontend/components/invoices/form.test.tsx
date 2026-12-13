import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { InvoiceFormFields } from "./form";

describe("InvoiceFormFields", () => {
  it("renders the three fields and the errors beside them", () => {
    render(
      <InvoiceFormFields
        customerName=""
        status="open"
        total="12.50"
        errors={{ customerName: "can't be blank", status: "is not valid", total: "is not valid" }}
        onCustomerNameChange={() => undefined}
        onStatusChange={() => undefined}
        onTotalChange={() => undefined}
      />,
    );

    expect(screen.getByTestId("billing.invoices.form.customer")).toHaveValue("");
    expect(screen.getByTestId("billing.invoices.form.status")).toHaveValue("open");
    expect(screen.getByTestId("billing.invoices.form.total")).toHaveValue("12.50");
    expect(screen.getByTestId("billing.invoices.form.customer.error")).toHaveTextContent(
      "can't be blank",
    );
    expect(screen.getByTestId("billing.invoices.form.status.error")).toHaveTextContent(
      "is not valid",
    );
    expect(screen.getByTestId("billing.invoices.form.total.error")).toHaveTextContent(
      "is not valid",
    );
  });

  it("reports field changes", () => {
    const onCustomerNameChange = vi.fn();
    const onStatusChange = vi.fn();
    const onTotalChange = vi.fn();

    render(
      <InvoiceFormFields
        customerName="Ada"
        status="open"
        total="12.50"
        errors={{}}
        onCustomerNameChange={onCustomerNameChange}
        onStatusChange={onStatusChange}
        onTotalChange={onTotalChange}
      />,
    );

    fireEvent.change(screen.getByTestId("billing.invoices.form.customer"), {
      target: { value: "Grace" },
    });
    fireEvent.change(screen.getByTestId("billing.invoices.form.status"), {
      target: { value: "paid" },
    });
    fireEvent.change(screen.getByTestId("billing.invoices.form.total"), {
      target: { value: "99.00" },
    });

    expect(onCustomerNameChange).toHaveBeenCalledWith("Grace");
    expect(onStatusChange).toHaveBeenCalledWith("paid");
    expect(onTotalChange).toHaveBeenCalledWith("99.00");
  });

  it("renders the error summary for a base error", () => {
    render(
      <InvoiceFormFields
        customerName="Ada"
        status="open"
        total="12.50"
        baseError="The invoice changed since you opened it."
        errors={{}}
        onCustomerNameChange={() => undefined}
        onStatusChange={() => undefined}
        onTotalChange={() => undefined}
      />,
    );

    expect(screen.getByTestId("billing.invoices.form.base-error")).toHaveTextContent(
      "The invoice changed since you opened it.",
    );
  });
});
