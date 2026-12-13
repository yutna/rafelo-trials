import { describe, expect, it } from "vitest";

import { initialInvoiceForm, invoiceFormPayload } from "./invoice_form";

describe("invoice form", () => {
  it("starts with an empty customer, open status, and empty total", () => {
    expect(initialInvoiceForm()).toEqual({ customerName: "", status: "open", total: "" });
  });

  it("keeps the submitted values in the payload", () => {
    expect(invoiceFormPayload({ customerName: "Ada", status: "paid", total: "1299.00" })).toEqual({
      customerName: "Ada",
      status: "paid",
      total: "1299.00",
    });
  });
});
