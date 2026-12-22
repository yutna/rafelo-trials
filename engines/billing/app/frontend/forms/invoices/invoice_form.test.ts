import { describe, expect, it } from "vitest";

import type { InvoiceFormPlain } from "./invoice_form.types";

import { InvoiceForm } from "./invoice_form";

const valid: InvoiceFormPlain = {
  customerName: "Ada",
  status: "open",
  total: "125000",
};

describe("InvoiceForm", () => {
  it("round-trips through plain data without sharing a reference", () => {
    const input = { ...valid };
    const form = InvoiceForm.fromPlain(input);

    input.customerName = "Grace";

    expect(form.toPlain()).toEqual(valid);
    expect(InvoiceForm.fromPlain(form.toPlain()).toPlain()).toEqual(form.toPlain());
    expect(form.toPlain()).not.toBe(form.toPlain());
  });

  it("accepts a valid form and returns its payload", () => {
    const form = InvoiceForm.fromPlain(valid);

    expect(form.issues()).toEqual([]);
    expect(form.toPayload()).toEqual({
      customerName: "Ada",
      status: "open",
      total: "125000",
    });
  });

  it("reports blank and too-long customer names", () => {
    expect(InvoiceForm.fromPlain({ ...valid, customerName: "   " }).issues()).toEqual([
      { field: "customerName", code: "blank" },
    ]);
    expect(InvoiceForm.fromPlain({ ...valid, customerName: "x".repeat(81) }).issues()).toEqual([
      { field: "customerName", code: "too_long" },
    ]);
    expect(InvoiceForm.fromPlain({ ...valid, customerName: "x".repeat(80) }).issues()).toEqual([]);
  });

  it("accepts only the open, paid, and cancelled statuses", () => {
    for (const status of ["open", "paid", "cancelled"]) {
      expect(InvoiceForm.fromPlain({ ...valid, status }).issues()).toEqual([]);
    }

    for (const status of ["draft", "void", ""]) {
      expect(InvoiceForm.fromPlain({ ...valid, status }).issues()).toEqual([
        { field: "status", code: "invalid" },
      ]);
    }
  });

  it("accepts only a whole-number total of zero or more", () => {
    for (const total of ["0", "125000", "000125"]) {
      expect(InvoiceForm.fromPlain({ ...valid, total }).issues()).toEqual([]);
    }

    expect(InvoiceForm.fromPlain({ ...valid, total: "" }).issues()).toEqual([
      { field: "total", code: "blank" },
    ]);
    for (const total of ["-1", "12.5", "1,250", "many", " 12"]) {
      expect(InvoiceForm.fromPlain({ ...valid, total }).issues()).toEqual([
        { field: "total", code: "invalid" },
      ]);
    }
  });

  it("returns no payload while issues remain", () => {
    expect(
      InvoiceForm.fromPlain({ ...valid, customerName: "", total: "many" }).toPayload(),
    ).toBeNull();
  });
});
