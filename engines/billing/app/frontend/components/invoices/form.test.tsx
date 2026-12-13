import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InvoiceFormFields } from "./form";

function fields(errors: Record<string, string>, baseError?: string) {
  return (
    <InvoiceFormFields
      customerName="Ada"
      status="open"
      total="1250.00"
      baseError={baseError}
      errors={errors}
      onCustomerNameChange={() => undefined}
      onStatusChange={() => undefined}
      onTotalChange={() => undefined}
    />
  );
}

describe("InvoiceFormFields", () => {
  it("renders the three fields and the errors beside them", () => {
    render(fields({ customerName: "can't be blank", total: "is not valid" }));

    expect(screen.getByTestId("billing.invoices.form.customer-name")).toHaveValue("Ada");
    expect(screen.getByTestId("billing.invoices.form.status")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.form.total")).toHaveValue("1250.00");
    expect(screen.getByTestId("billing.invoices.form.customer-name.error")).toHaveTextContent(
      "can't be blank",
    );
    expect(screen.getByTestId("billing.invoices.form.total.error")).toHaveTextContent(
      "is not valid",
    );
  });

  it("shows the status error beside the select", () => {
    render(fields({ status: "Choose open, paid, or cancelled." }));

    expect(screen.getByTestId("billing.invoices.form.status.error")).toHaveTextContent(
      "Choose open, paid, or cancelled.",
    );
    expect(screen.getByTestId("billing.invoices.form.status.field")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("shows the base error after a conflicting save", () => {
    render(fields({}, "The record changed since you opened it."));

    expect(screen.getByTestId("billing.invoices.form.base-error")).toHaveTextContent(
      "The record changed since you opened it.",
    );
  });
});
