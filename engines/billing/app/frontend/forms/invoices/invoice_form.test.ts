import { describe, expect, it } from "vitest";

import type { InvoiceFormPlain } from "./invoice_form.types";

import { InvoiceForm } from "./invoice_form";

const valid: InvoiceFormPlain = {
  customerName: "Ada",
  status: "open",
  total: "1250.00",
  currency: { code: "THB", exponent: 2 },
};

describe("InvoiceForm", () => {
  it("round-trips through plain data without sharing a reference", () => {
    const input = {
      ...valid,
      currency: { code: "THB", exponent: 2 },
    };
    const form = InvoiceForm.fromPlain(input);

    input.currency.code = "USD";

    expect(form.toPlain()).toEqual(valid);
    expect(InvoiceForm.fromPlain(form.toPlain()).toPlain()).toEqual(form.toPlain());
    expect(form.toPlain()).not.toBe(form.toPlain());
    expect(form.toPlain().currency).not.toBe(form.toPlain().currency);
  });

  it("accepts the valid form and builds its payload", () => {
    const form = InvoiceForm.fromPlain(valid);

    expect(form.issues()).toEqual([]);
    expect(form.payload()).toEqual({ customerName: "Ada", status: "open", total: "1250.00" });
  });

  it("reports blank and too-long customer names", () => {
    expect(InvoiceForm.fromPlain({ ...valid, customerName: "   " }).issues()).toEqual([
      { field: "customerName", code: "blank" },
    ]);
    expect(InvoiceForm.fromPlain({ ...valid, customerName: "x".repeat(81) }).issues()).toEqual([
      { field: "customerName", code: "too_long" },
    ]);
  });

  it("accepts only the open, paid, and cancelled statuses", () => {
    for (const status of ["open", "paid", "cancelled"]) {
      expect(InvoiceForm.fromPlain({ ...valid, status }).issues()).toEqual([]);
    }

    expect(InvoiceForm.fromPlain({ ...valid, status: "void" }).issues()).toEqual([
      { field: "status", code: "invalid" },
    ]);
    expect(InvoiceForm.fromPlain({ ...valid, status: "" }).issues()).toEqual([
      { field: "status", code: "blank" },
    ]);
  });

  it("checks the total against the currency exponent", () => {
    expect(InvoiceForm.fromPlain({ ...valid, total: "1250" }).issues()).toEqual([]);
    expect(InvoiceForm.fromPlain({ ...valid, total: "1250.5" }).issues()).toEqual([]);
    expect(InvoiceForm.fromPlain({ ...valid, total: "" }).issues()).toEqual([
      { field: "total", code: "blank" },
    ]);
    for (const total of ["-1", "12.345", "1,250.00", "abc"]) {
      expect(InvoiceForm.fromPlain({ ...valid, total }).issues()).toEqual([
        { field: "total", code: "invalid" },
      ]);
    }
    expect(
      InvoiceForm.fromPlain({
        ...valid,
        total: "1250.5",
        currency: { code: "JPY", exponent: 0 },
      }).issues(),
    ).toEqual([{ field: "total", code: "invalid" }]);
  });

  it("refuses to build a payload while issues remain", () => {
    expect(() => InvoiceForm.fromPlain({ ...valid, customerName: "" }).payload()).toThrow(
      "invoice_form.invalid",
    );
  });
});
