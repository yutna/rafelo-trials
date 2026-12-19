import { describe, expect, it } from "vitest";

import { INVOICE_STATUSES, initialInvoiceForm, invoiceFormPayload } from "./invoice_form";

describe("invoice form", () => {
  it("starts empty with an open status and copies initial values", () => {
    expect(initialInvoiceForm()).toEqual({ customerName: "", status: "open", total: "" });
    expect(initialInvoiceForm({ customerName: "Ada", status: "paid", total: "1250.00" })).toEqual({
      customerName: "Ada",
      status: "paid",
      total: "1250.00",
    });
  });

  it("accepts only the invoice statuses the form offers", () => {
    expect(INVOICE_STATUSES).toEqual(["open", "paid", "cancelled"]);
  });

  it("builds the create payload from the entered values", () => {
    expect(invoiceFormPayload({ customerName: "Ada", status: "open", total: "1250.00" })).toEqual({
      customerName: "Ada",
      status: "open",
      total: "1250.00",
    });
  });
});
