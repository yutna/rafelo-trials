import type {
  InvoiceFormIssue,
  InvoiceFormPayload,
  InvoiceFormPlain,
} from "./invoice_form.types";

const STATUSES = ["open", "paid", "cancelled"] as const;
const TOTAL = /^\d+(\.\d{1,2})?$/;

export function initialInvoiceForm(): InvoiceFormPlain {
  return { customerName: "", status: "open", total: "" };
}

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
    if (this.plain.customerName.trim() === "") {
      issues.push({ field: "customerName", code: "blank" });
    } else if (this.plain.customerName.length > 80) {
      issues.push({ field: "customerName", code: "too_long" });
    }
    if (!(STATUSES as readonly string[]).includes(this.plain.status)) {
      issues.push({ field: "status", code: "invalid" });
    }
    if (this.plain.total.trim() === "") {
      issues.push({ field: "total", code: "blank" });
    } else if (!TOTAL.test(this.plain.total.trim())) {
      issues.push({ field: "total", code: "invalid" });
    }
    return issues;
  }

  toPlain(): InvoiceFormPlain {
    return { ...this.plain };
  }

  toPayload(): InvoiceFormPayload | null {
    if (this.issues().length > 0) return null;
    return {
      customerName: this.plain.customerName.trim(),
      status: this.plain.status,
      total: this.plain.total.trim(),
    };
  }
}
