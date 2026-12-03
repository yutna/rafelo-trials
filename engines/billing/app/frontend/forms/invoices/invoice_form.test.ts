import { describe, expect, it } from "vitest";

import { initialInvoiceForm, invoiceFormPayload } from "./invoice_form";

describe("invoice form", () => {
  it("starts open with empty fields", () => {
    expect(initialInvoiceForm()).toEqual({ customerName: "", status: "open", total: "" });
  });

  it("builds the payload the controller accepts", () => {
    expect(
      invoiceFormPayload({ customerName: "Ada Example", status: "paid", total: "1250" }),
    ).toEqual({ customerName: "Ada Example", status: "paid", total: "1250" });
  });
});
