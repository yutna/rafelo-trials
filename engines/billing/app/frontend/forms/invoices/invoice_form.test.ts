import { describe, expect, it } from "vitest";

import { InvoiceForm, INVOICE_STATUSES } from "./invoice_form";

describe("InvoiceForm", () => {
  it("round-trips through plain data", () => {
    const form = InvoiceForm.fromPlain({ customerName: "Ada", status: "open", total: "1250.50" });
    expect(InvoiceForm.fromPlain(form.toPlain()).toPlain()).toEqual(form.toPlain());
  });

  it("accepts each allowed status and a whole or two-decimal total", () => {
    for (const status of INVOICE_STATUSES) {
      expect(
        InvoiceForm.fromPlain({ customerName: "Ada", status, total: "1000" }).issues(),
      ).toEqual([]);
      expect(
        InvoiceForm.fromPlain({ customerName: "Ada", status, total: "1000.25" }).issues(),
      ).toEqual([]);
    }
  });

  it("reports blank, too-long, invalid-status, and invalid-total issues without throwing", () => {
    expect(
      InvoiceForm.fromPlain({ customerName: "", status: "draft", total: "" }).issues(),
    ).toEqual([
      { field: "customerName", code: "blank" },
      { field: "status", code: "invalid" },
      { field: "total", code: "blank" },
    ]);
    expect(
      InvoiceForm.fromPlain({
        customerName: "x".repeat(81),
        status: "open",
        total: "-1",
      }).issues(),
    ).toEqual([
      { field: "customerName", code: "too_long" },
      { field: "total", code: "invalid" },
    ]);
    expect(
      InvoiceForm.fromPlain({ customerName: "Ada", status: "paid", total: "10.123" }).issues(),
    ).toEqual([{ field: "total", code: "invalid" }]);
  });

  it("returns a trimmed payload only when the form is valid", () => {
    const form = InvoiceForm.fromPlain({
      customerName: " Ada ",
      status: "cancelled",
      total: " 42.50 ",
    });
    expect(form.toPayload()).toEqual({
      customerName: "Ada",
      status: "cancelled",
      total: "42.50",
    });
    expect(
      InvoiceForm.fromPlain({ customerName: "", status: "open", total: "1" }).toPayload(),
    ).toBe(null);
  });
});
