import "@testing-library/jest-dom/vitest";
import en from "@billing/locales/en.json";
import { render, screen } from "@testing-library/react";
import i18next from "i18next";
import { beforeAll, describe, expect, it } from "vitest";

import { InvoiceFormFields } from "./form";

beforeAll(async () => {
  if (!i18next.isInitialized) {
    await i18next.init({ lng: "en", resources: { en: { billing: en } } });
  }
  i18next.addResourceBundle("en", "billing", en, true, true);
  await i18next.changeLanguage("en");
});

describe("InvoiceFormFields", () => {
  it("renders each field with its own error", () => {
    render(
      <InvoiceFormFields
        customerName="Ada"
        status="paid"
        total="1250.00"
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
    expect(screen.getByTestId("billing.invoices.form.status")).toHaveTextContent("Paid");
    expect(screen.getByTestId("billing.invoices.form.status.error")).toHaveTextContent(
      "is not valid",
    );
    expect(screen.getByTestId("billing.invoices.form.total")).toHaveValue("1250.00");
    expect(screen.getByTestId("billing.invoices.form.total.error")).toHaveTextContent(
      "is not valid",
    );
  });

  it("renders the error summary for a base error", () => {
    render(
      <InvoiceFormFields
        customerName="Ada"
        status="open"
        total="10.00"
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
