import { describe, expect, it } from "vitest";

import { InvoiceForm, initialInvoiceForm } from "./invoice_form";

describe("InvoiceForm", () => {
  it("starts with the open status and reports no issues for a valid invoice", () => {
    expect(initialInvoiceForm()).toEqual({ customerName: "", status: "open", total: "" });

    const form = InvoiceForm.fromPlain({ customerName: "Ada", status: "open", total: "120.50" });

    expect(form.issues(2)).toEqual([]);
  });

  it("reports blank and too-long values with stable issue codes", () => {
    const blank = InvoiceForm.fromPlain({ customerName: "", status: "draft", total: "" });

    expect(blank.issues(2)).toEqual([
      { field: "customerName", code: "blank" },
      { field: "status", code: "invalid" },
      { field: "total", code: "blank" },
    ]);

    const tooLong = InvoiceForm.fromPlain({
      customerName: "x".repeat(81),
      status: "paid",
      total: "1.234",
    });

    expect(tooLong.issues(2)).toEqual([
      { field: "customerName", code: "too_long" },
      { field: "total", code: "invalid" },
    ]);
    expect(tooLong.issues(3)).toEqual([{ field: "customerName", code: "too_long" }]);
  });

  it("rejects negative and non-numeric totals", () => {
    for (const total of ["-1", "abc", "1e2"]) {
      const form = InvoiceForm.fromPlain({ customerName: "Ada", status: "open", total });

      expect(form.issues(2)).toEqual([{ field: "total", code: "invalid" }]);
    }
  });

  it("round-trips through plain data without sharing references", () => {
    const input = { customerName: "Ada", status: "open", total: " 120.50 " };
    const form = InvoiceForm.fromPlain(input);
    const plain = form.toPlain() as { customerName: string };
    const payload = form.toPayload() as { customerName: string };

    expect(form.toPayload()).toEqual({ customerName: "Ada", status: "open", total: "120.50" });

    input.customerName = "Changed";
    plain.customerName = "Changed";
    payload.customerName = "Changed";

    expect(form.toPlain()).toEqual({ customerName: "Ada", status: "open", total: " 120.50 " });
  });
});
