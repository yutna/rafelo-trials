import { describe, expect, it } from "vitest";

import { InvoiceForm } from "./invoice_form";

describe("InvoiceForm", () => {
  it("reports blank input without throwing", () => {
    expect(InvoiceForm.blank().issues()).toEqual([
      { field: "customerName", code: "blank" },
      { field: "total", code: "blank" },
    ]);
  });

  it("accepts the three invoice statuses", () => {
    for (const status of ["open", "paid", "cancelled"]) {
      const form = InvoiceForm.fromPlain({ customerName: "Ada", status, total: "1250.00" });
      expect(form.issues()).toEqual([]);
    }
  });

  it("rejects an unknown status", () => {
    const form = InvoiceForm.fromPlain({ customerName: "Ada", status: "draft", total: "1250.00" });
    expect(form.issues()).toEqual([{ field: "status", code: "invalid" }]);
  });

  it("reports an invalid total, a zero total, and more than two decimals", () => {
    expect(
      InvoiceForm.fromPlain({ customerName: "Ada", status: "open", total: "12.345" }).issues(),
    ).toEqual([{ field: "total", code: "invalid" }]);
    expect(
      InvoiceForm.fromPlain({ customerName: "Ada", status: "open", total: "0.00" }).issues(),
    ).toEqual([{ field: "total", code: "not_positive" }]);
    expect(
      InvoiceForm.fromPlain({ customerName: "Ada", status: "open", total: "twelve" }).issues(),
    ).toEqual([{ field: "total", code: "invalid" }]);
  });

  it("reports a customer name that is too long", () => {
    const form = InvoiceForm.fromPlain({
      customerName: "a".repeat(81),
      status: "open",
      total: "1250",
    });
    expect(form.issues()).toEqual([{ field: "customerName", code: "too_long" }]);
  });

  it("converts a typed amount to minor units only when every field is valid", () => {
    const form = InvoiceForm.fromPlain({
      customerName: "Ada",
      status: "paid",
      total: "1250.5",
    });
    expect(form.toPayload()).toEqual({
      customerName: "Ada",
      status: "paid",
      totalMinor: 125050,
    });
    expect(InvoiceForm.blank().toPayload()).toBeNull();
  });

  it("round-trips through plain data", () => {
    const form = InvoiceForm.fromPlain({ customerName: "Ada", status: "open", total: "1250.00" });
    expect(InvoiceForm.fromPlain(form.toPlain()).toPlain()).toEqual(form.toPlain());
  });
});
