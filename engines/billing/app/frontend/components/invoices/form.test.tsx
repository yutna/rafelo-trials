import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InvoiceFormFields } from "./form";

describe("InvoiceFormFields", () => {
  it("renders the customer, status, and total fields with their errors", () => {
    render(
      <InvoiceFormFields
        customerName="Ada"
        status="open"
        total="1000.00"
        errors={{
          customerName: "can't be blank",
          status: "is not valid",
          total: "is not valid",
        }}
        onCustomerNameChange={() => undefined}
        onStatusChange={() => undefined}
        onTotalChange={() => undefined}
      />,
    );

    expect(screen.getByTestId("billing.invoices.form.customer")).toHaveValue("Ada");
    expect(screen.getByTestId("billing.invoices.form.customer.error")).toHaveTextContent(
      "can't be blank",
    );
    expect(screen.getByTestId("billing.invoices.form.status")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByTestId("billing.invoices.form.status.error")).toHaveTextContent(
      "is not valid",
    );
    expect(screen.getByTestId("billing.invoices.form.total")).toHaveValue("1000.00");
    expect(screen.getByTestId("billing.invoices.form.total.error")).toHaveTextContent(
      "is not valid",
    );
  });

  it("renders the error summary for a base error", () => {
    render(
      <InvoiceFormFields
        customerName="Ada"
        status="open"
        total="1000.00"
        baseError="The record changed since you opened it."
        errors={{}}
        onCustomerNameChange={() => undefined}
        onStatusChange={() => undefined}
        onTotalChange={() => undefined}
      />,
    );

    expect(screen.getByTestId("billing.invoices.form.base-error")).toHaveTextContent(
      "The record changed since you opened it.",
    );
  });
});
