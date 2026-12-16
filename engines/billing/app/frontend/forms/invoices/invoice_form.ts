import type { InvoiceFormIssue, InvoiceFormPlain } from "./invoice_form.types";

export const INVOICE_STATUSES = ["open", "paid", "cancelled"] as const;

export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

const TOTAL_PATTERN = /^\d+(?:\.\d{1,2})?$/;

export class InvoiceForm {
  private constructor(private readonly plain: InvoiceFormPlain) {}

  static fromPlain(plain: InvoiceFormPlain): InvoiceForm {
    return new InvoiceForm({
      customerName: plain.customerName,
      status: plain.status,
      total: plain.total,
    });
  }

  issues(): InvoiceFormIssue[] {
    const issues: InvoiceFormIssue[] = [];
    const customerName = this.plain.customerName.trim();
    if (customerName === "") issues.push({ field: "customerName", code: "blank" });
    else if (customerName.length > 80) issues.push({ field: "customerName", code: "too_long" });

    if (!(INVOICE_STATUSES as readonly string[]).includes(this.plain.status)) {
      issues.push({ field: "status", code: "invalid" });
    }

    const total = this.plain.total.trim();
    if (total === "") issues.push({ field: "total", code: "blank" });
    else if (!TOTAL_PATTERN.test(total)) issues.push({ field: "total", code: "invalid" });

    return issues;
  }

  toPlain(): InvoiceFormPlain {
    return {
      customerName: this.plain.customerName,
      status: this.plain.status,
      total: this.plain.total,
    };
  }

  toPayload(): InvoiceFormPlain | null {
    if (this.issues().length > 0) return null;
    const plain = this.toPlain();
    return {
      customerName: plain.customerName.trim(),
      status: plain.status,
      total: plain.total.trim(),
    };
  }
}
