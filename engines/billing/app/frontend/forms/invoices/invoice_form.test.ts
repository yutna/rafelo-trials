import { describe, expect, it } from "vitest";

import { initialInvoiceForm, InvoiceForm } from "./invoice_form";

describe("InvoiceForm", () => {
  it("starts with status open and round-trips plain data", () => {
    expect(initialInvoiceForm()).toEqual({ customerName: "", status: "open", total: "" });
    const input = { customerName: "Ada", status: "paid", total: "10.00" };
    const form = InvoiceForm.fromPlain(input);
    input.customerName = "Grace";

    expect(InvoiceForm.fromPlain(form.toPlain()).toPlain()).toEqual({
      customerName: "Ada",
      status: "paid",
      total: "10.00",
    });
  });

  it("reports blank, too-long, and invalid input without throwing", () => {
    expect(
      InvoiceForm.fromPlain({ customerName: " ", status: "draft", total: "abc" }).issues(),
    ).toEqual([
      { field: "customerName", code: "blank" },
      { field: "status", code: "invalid" },
      { field: "total", code: "invalid" },
    ]);
    expect(
      InvoiceForm.fromPlain({ customerName: "a".repeat(81), status: "open", total: "" }).issues(),
    ).toEqual([
      { field: "customerName", code: "too_long" },
      { field: "total", code: "blank" },
    ]);
  });

  it("converts valid input to the payload and refuses invalid input", () => {
    expect(
      InvoiceForm.fromPlain({
        customerName: "  Ada  ",
        status: "cancelled",
        total: " 1250.00 ",
      }).toPayload(),
    ).toEqual({
      customerName: "Ada",
      status: "cancelled",
      total: "1250.00",
    });
    expect(
      InvoiceForm.fromPlain({ customerName: "Ada", status: "open", total: "12.345" }).toPayload(),
    ).toBeNull();
  });
});
