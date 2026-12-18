import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InvoicesFormFields } from "./form";

describe("InvoicesFormFields", () => {
  it("renders the design-system fields and their errors", () => {
    render(
      <InvoicesFormFields
        customerName="Ada"
        status="open"
        total="125.50"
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
    expect(screen.getByTestId("billing.invoices.form.status")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.form.total")).toHaveValue("125.50");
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

  it("shows a base error summary", () => {
    render(
      <InvoicesFormFields
        customerName="Ada"
        status="open"
        total="125.50"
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
