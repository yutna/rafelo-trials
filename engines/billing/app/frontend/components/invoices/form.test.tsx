import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { InvoiceFormFields } from "./form";

const noop = () => undefined;

function fields(props: Partial<Parameters<typeof InvoiceFormFields>[0]> = {}) {
  return (
    <InvoiceFormFields
      customerName="Ada"
      status="open"
      total="120.50"
      currency="THB"
      errors={{}}
      onCustomerNameChange={noop}
      onStatusChange={noop}
      onTotalChange={noop}
      {...props}
    />
  );
}

describe("InvoiceFormFields", () => {
  it("renders customer name, status, and total with their errors", () => {
    render(
      fields({
        errors: {
          customerName: "can't be blank",
          status: "is not valid",
          total: "is not valid",
        },
      }),
    );

    expect(screen.getByTestId("billing.invoices.form.customer_name")).toHaveValue("Ada");
    expect(screen.getByTestId("billing.invoices.form.status")).toBeInTheDocument();
    expect(screen.getByTestId("billing.invoices.form.total")).toHaveValue("120.50");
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

  it("offers only open, paid, and cancelled and reports the chosen status", async () => {
    const onStatusChange = vi.fn();
    render(fields({ onStatusChange }));

    await userEvent.click(screen.getByTestId("billing.invoices.form.status"));
    expect(screen.getByTestId("billing.invoices.form.status.option.open")).toBeInTheDocument();
    expect(screen.getByTestId("billing.invoices.form.status.option.paid")).toBeInTheDocument();
    expect(screen.getByTestId("billing.invoices.form.status.option.cancelled")).toBeInTheDocument();
    expect(
      screen.queryByTestId("billing.invoices.form.status.option.draft"),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByTestId("billing.invoices.form.status.option.paid"));
    expect(onStatusChange).toHaveBeenCalledWith("paid");
  });

  it("shows the error summary for a base error", () => {
    render(fields({ baseError: "The invoice could not be saved." }));

    expect(screen.getByTestId("billing.invoices.form.base-error")).toHaveTextContent(
      "The invoice could not be saved.",
    );
  });
});
