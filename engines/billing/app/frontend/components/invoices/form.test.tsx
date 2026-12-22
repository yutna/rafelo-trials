import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { InvoiceFormFields } from "./form";

const statusOptions = [
  { id: "open", label: "Open" },
  { id: "paid", label: "Paid" },
  { id: "cancelled", label: "Cancelled" },
];

function renderFields(overrides: Partial<Parameters<typeof InvoiceFormFields>[0]> = {}) {
  const props = {
    customerName: "Ada",
    status: "open",
    total: "125000",
    statusOptions,
    errors: {},
    onCustomerNameChange: () => undefined,
    onStatusChange: () => undefined,
    onTotalChange: () => undefined,
    ...overrides,
  };
  return render(
    <I18nProvider locale="en" timeZone="UTC">
      <InvoiceFormFields {...props} />
    </I18nProvider>,
  );
}

describe("InvoiceFormFields", () => {
  it("renders the customer, status, and total design-system controls", async () => {
    const onStatusChange = vi.fn();
    renderFields({ onStatusChange });

    expect(screen.getByTestId("billing.invoices.form.customer")).toHaveValue("Ada");
    expect(screen.getByTestId("billing.invoices.form.status")).toBeInTheDocument();
    expect(screen.getByTestId("billing.invoices.form.total")).toHaveValue("125000");
    expect(screen.getByTestId("billing.invoices.form.total.hint")).toBeInTheDocument();

    await userEvent.click(screen.getByTestId("billing.invoices.form.status"));
    expect(await screen.findByTestId("billing.invoices.form.status.option.open")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.form.status.option.paid")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.form.status.option.cancelled")).toBeVisible();
    await userEvent.click(screen.getByTestId("billing.invoices.form.status.option.paid"));
    expect(onStatusChange).toHaveBeenCalledWith("paid");
  });

  it("renders the field errors next to their controls", () => {
    renderFields({
      customerName: "",
      status: "draft",
      total: "many",
      errors: {
        customerName: "can't be blank",
        status: "is not valid",
        total: "is not valid",
      },
    });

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

  it("renders the base error summary", () => {
    renderFields({ baseError: "The invoice could not be saved." });

    expect(screen.getByTestId("billing.invoices.form.base-error")).toHaveTextContent(
      "The invoice could not be saved.",
    );
  });
});
