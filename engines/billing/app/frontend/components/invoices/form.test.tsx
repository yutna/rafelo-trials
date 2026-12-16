import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InvoicesFormFields } from "./form";

const noop = () => undefined;

describe("InvoicesFormFields", () => {
  it("renders the customer name, status, and total fields with their errors", () => {
    render(
      <InvoicesFormFields
        customerName="Ada"
        status="open"
        total="1250.50"
        errors={{ customerName: "can't be blank", status: "is not valid", total: "is not valid" }}
        onCustomerNameChange={noop}
        onStatusChange={noop}
        onTotalChange={noop}
      />,
    );

    expect(screen.getByTestId("billing.invoices.form.customer_name")).toHaveValue("Ada");
    expect(screen.getByTestId("billing.invoices.form.status")).toBeInTheDocument();
    expect(screen.getByTestId("billing.invoices.form.total")).toHaveValue("1250.50");
    expect(screen.getByTestId("billing.invoices.form.customer_name.error")).toHaveTextContent(
      "can't be blank",
    );
    expect(screen.getByTestId("billing.invoices.form.status.error")).toHaveTextContent(
      "is not valid",
    );
    expect(screen.getByTestId("billing.invoices.form.total.error")).toHaveTextContent(
      "is not valid",
    );
  });

  it("renders the base error summary", () => {
    render(
      <InvoicesFormFields
        customerName="Ada"
        status="paid"
        total="10"
        baseError="The record changed since you opened it."
        errors={{}}
        onCustomerNameChange={noop}
        onStatusChange={noop}
        onTotalChange={noop}
      />,
    );

    expect(screen.getByTestId("billing.invoices.form.base-error")).toHaveTextContent(
      "The record changed since you opened it.",
    );
  });
});
