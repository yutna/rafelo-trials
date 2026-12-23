import { describe, expect, it } from "vitest";

import { InvoiceForm } from "./invoice_form";

const THB = { code: "THB", exponent: 2 };

describe("InvoiceForm", () => {
  it("round-trips through plain data and returns a trimmed payload when valid", () => {
    const plain = { customerName: " Ada ", status: "paid", total: " 1250.50 " };
    const form = InvoiceForm.fromPlain(plain, THB);

    expect(form.issues()).toEqual([]);
    expect(form.toPlain()).toEqual(plain);
    expect(InvoiceForm.fromPlain(form.toPlain(), THB).toPlain()).toEqual(plain);
    expect(form.toPayload()).toEqual({ customerName: "Ada", status: "paid", total: "1250.50" });
  });

  it("reports blank and invalid fields without throwing", () => {
    const form = InvoiceForm.fromPlain({ customerName: "", status: "draft", total: "1.234" }, THB);

    expect(form.issues()).toEqual([
      { field: "customerName", code: "blank" },
      { field: "status", code: "invalid" },
      { field: "total", code: "invalid" },
    ]);
    expect(form.toPayload()).toBeNull();
  });

  it("reports a long customer name and blank fields", () => {
    const longName = "a".repeat(81);

    expect(
      InvoiceForm.fromPlain({ customerName: longName, status: "", total: "" }, THB).issues(),
    ).toEqual([
      { field: "customerName", code: "too_long" },
      { field: "status", code: "blank" },
      { field: "total", code: "blank" },
    ]);
  });

  it("uses the currency exponent for the fractional part", () => {
    const jpy = { code: "JPY", exponent: 0 };
    const kwd = { code: "KWD", exponent: 3 };

    expect(
      InvoiceForm.fromPlain({ customerName: "Ada", status: "open", total: "1250" }, jpy).issues(),
    ).toEqual([]);
    expect(
      InvoiceForm.fromPlain({ customerName: "Ada", status: "open", total: "1250.5" }, jpy).issues(),
    ).toEqual([{ field: "total", code: "invalid" }]);
    expect(
      InvoiceForm.fromPlain(
        { customerName: "Ada", status: "open", total: "1250.123" },
        kwd,
      ).issues(),
    ).toEqual([]);
  });
});
