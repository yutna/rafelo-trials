import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InvoiceFormFields } from "./form";

const statusOptions = [
  { id: "open", label: "Open" },
  { id: "paid", label: "Paid" },
  { id: "cancelled", label: "Cancelled" },
];

const handlers = {
  onCustomerNameChange: () => undefined,
  onStatusChange: () => undefined,
  onTotalChange: () => undefined,
};

describe("InvoiceFormFields", () => {
  it("renders the customer, status, and total fields and their errors", () => {
    render(
      <InvoiceFormFields
        customerName="Ada"
        status="open"
        total="1250.00"
        statusOptions={statusOptions}
        errors={{ customerName: "can't be blank", status: "is not valid", total: "is not valid" }}
        {...handlers}
      />,
    );

    expect(screen.getByTestId("billing.invoices.form.customer")).toHaveValue("Ada");
    expect(screen.getByTestId("billing.invoices.form.status")).toHaveTextContent("Open");
    expect(screen.getByTestId("billing.invoices.form.total")).toHaveValue("1250.00");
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

  it("shows a base error after a conflicting save", () => {
    render(
      <InvoiceFormFields
        customerName="Ada"
        status="open"
        total="1250.00"
        statusOptions={statusOptions}
        baseError="The invoice changed since you opened it."
        errors={{}}
        {...handlers}
      />,
    );

    expect(screen.getByTestId("billing.invoices.form.base-error")).toHaveTextContent(
      "The invoice changed since you opened it.",
    );
  });
});
