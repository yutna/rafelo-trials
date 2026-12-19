import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import i18next from "i18next";
import { beforeEach, describe, expect, it } from "vitest";

import { InvoiceFormFields } from "./form";

async function initBilling() {
  await i18next.init({
    lng: "en",
    ns: ["billing"],
    defaultNS: "billing",
    resources: {
      en: {
        billing: {
          invoices: {
            customer_name: "Customer name",
            status: "Status",
            total: "Total",
            statuses: { open: "Open", paid: "Paid", cancelled: "Cancelled" },
          },
        },
      },
    },
  });
}

function renderForm(overrides: Partial<Parameters<typeof InvoiceFormFields>[0]> = {}) {
  return render(
    <I18nProvider locale="en" timeZone="UTC">
      <InvoiceFormFields
        customerName="Ada"
        status="open"
        total="1250.00"
        errors={{}}
        onCustomerNameChange={() => undefined}
        onStatusChange={() => undefined}
        onTotalChange={() => undefined}
        {...overrides}
      />
    </I18nProvider>,
  );
}

describe("InvoiceFormFields", () => {
  beforeEach(async () => {
    await initBilling();
  });

  it("renders the customer, status, and total fields", () => {
    renderForm();

    expect(screen.getByTestId("billing.invoices.form.customer")).toHaveValue("Ada");
    expect(screen.getByTestId("billing.invoices.form.status")).toHaveTextContent("Open");
    expect(screen.getByTestId("billing.invoices.form.total")).toHaveValue("1250.00");
  });

  it("shows field errors next to their fields", () => {
    renderForm({ errors: { customerName: "can't be blank", total: "is not valid" } });

    expect(screen.getByTestId("billing.invoices.form.customer.error")).toHaveTextContent(
      "can't be blank",
    );
    expect(screen.getByTestId("billing.invoices.form.total.error")).toHaveTextContent(
      "is not valid",
    );
  });

  it("shows a base error after a conflict", () => {
    renderForm({ baseError: "The record changed since you opened it." });

    expect(screen.getByTestId("billing.invoices.form.base-error")).toHaveTextContent(
      "The record changed since you opened it.",
    );
  });
});
