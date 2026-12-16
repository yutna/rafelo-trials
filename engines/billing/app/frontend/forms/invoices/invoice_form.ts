import type {
  InvoiceFormIssue,
  InvoiceFormPayload,
  InvoiceFormPlain,
  InvoiceStatus,
} from "./invoice_form.types";

export const INVOICE_STATUSES: readonly InvoiceStatus[] = ["open", "paid", "cancelled"];
const MAX_CUSTOMER_NAME = 80;

export function initialInvoiceForm(): InvoiceFormPlain {
  return { customerName: "", status: "open", total: "" };
}

function isValidAmount(value: string, exponent: number): boolean {
  if (!/^\d+(?:\.\d+)?$/.test(value)) return false;

  const decimals = value.includes(".") ? value.split(".", 2)[1].length : 0;
  return decimals <= exponent;
}

export class InvoiceForm {
  private constructor(private readonly values: InvoiceFormPlain) {}

  static fromPlain(plain: InvoiceFormPlain): InvoiceForm {
    return new InvoiceForm({
      customerName: plain.customerName,
      status: plain.status,
      total: plain.total,
    });
  }

  issues(exponent: number): InvoiceFormIssue[] {
    const issues: InvoiceFormIssue[] = [];

    if (this.values.customerName.trim() === "") {
      issues.push({ field: "customerName", code: "blank" });
    } else if (this.values.customerName.length > MAX_CUSTOMER_NAME) {
      issues.push({ field: "customerName", code: "too_long" });
    }

    if (!INVOICE_STATUSES.includes(this.values.status as InvoiceStatus)) {
      issues.push({ field: "status", code: "invalid" });
    }

    if (this.values.total.trim() === "") {
      issues.push({ field: "total", code: "blank" });
    } else if (!isValidAmount(this.values.total.trim(), exponent)) {
      issues.push({ field: "total", code: "invalid" });
    }

    return issues;
  }

  toPayload(): InvoiceFormPayload {
    return {
      customerName: this.values.customerName,
      status: this.values.status,
      total: this.values.total.trim(),
    };
  }

  toPlain(): InvoiceFormPlain {
    return { ...this.values };
  }
}
