import { describe, expect, it } from "vitest";

import { initialInvoiceForm, invoiceFormPayload } from "./invoice_form";

describe("invoice form", () => {
  it("starts empty with the open status", () => {
    expect(initialInvoiceForm()).toEqual({ customerName: "", status: "open", total: "" });
  });

  it("converts form values to the submit payload", () => {
    expect(invoiceFormPayload({ customerName: "Ada", status: "paid", total: "125.50" })).toEqual({
      customerName: "Ada",
      status: "paid",
      total: "125.50",
    });
  });
});
