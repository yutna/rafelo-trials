import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InvoiceFormFields } from "./form";

describe("InvoiceFormFields", () => {
  it("renders the design-system fields with their values and errors", () => {
    render(
      <InvoiceFormFields
        customerName="Ada"
        status="paid"
        total="1250.00"
        errors={{ customerName: "can't be blank", total: "is not valid" }}
        onCustomerNameChange={() => undefined}
        onStatusChange={() => undefined}
        onTotalChange={() => undefined}
      />,
    );

    expect(screen.getByTestId("billing.invoices.form.customer")).toHaveValue("Ada");
    expect(screen.getByTestId("billing.invoices.form.status")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.form.total")).toHaveValue("1250.00");
    expect(screen.getByTestId("billing.invoices.form.total-hint")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.form.customer.error")).toHaveTextContent(
      "can't be blank",
    );
    expect(screen.getByTestId("billing.invoices.form.total.error")).toHaveTextContent(
      "is not valid",
    );
  });

  it("shows a base error summary and the status error", () => {
    render(
      <InvoiceFormFields
        customerName="Ada"
        status="open"
        total=""
        baseError="The invoice could not be saved."
        errors={{ status: "is not valid" }}
        onCustomerNameChange={() => undefined}
        onStatusChange={() => undefined}
        onTotalChange={() => undefined}
      />,
    );

    expect(screen.getByTestId("billing.invoices.form.base-error")).toHaveTextContent(
      "The invoice could not be saved.",
    );
    expect(screen.getByTestId("billing.invoices.form.status.error")).toHaveTextContent(
      "is not valid",
    );
  });
});
