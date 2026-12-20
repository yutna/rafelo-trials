import { describe, expect, it } from "vitest";

import { initialInvoiceForm, invoiceFormPayload } from "./invoice_form";

describe("invoice form", () => {
  it("starts empty with the open status", () => {
    expect(initialInvoiceForm()).toEqual({ customerName: "", status: "open", total: "" });
  });

  it("copies the entered values into the payload", () => {
    expect(invoiceFormPayload({ customerName: "Ada", status: "paid", total: "125000" })).toEqual({
      customerName: "Ada",
      status: "paid",
      total: "125000",
    });
  });
});
