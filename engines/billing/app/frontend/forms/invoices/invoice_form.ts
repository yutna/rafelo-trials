import type {
  InvoiceFormIssue,
  InvoiceFormPayload,
  InvoiceFormPlain,
  InvoiceFormStatus,
} from "./invoice_form.types";

export const INVOICE_FORM_STATUSES = [
  "open",
  "paid",
  "cancelled",
] as const satisfies readonly InvoiceFormStatus[];

export const MAX_CUSTOMER_NAME_LENGTH = 80;

const isFormStatus = (value: string): value is InvoiceFormStatus =>
  (INVOICE_FORM_STATUSES as readonly string[]).includes(value);

const isWholeNumber = (value: string): boolean => /^\d+$/.test(value);

export class InvoiceForm {
  private constructor(private readonly plain: InvoiceFormPlain) {}

  static fromPlain(plain: InvoiceFormPlain): InvoiceForm {
    return new InvoiceForm({
      customerName: plain.customerName,
      status: plain.status,
      total: plain.total,
    });
  }

  // Input from a person stays raw; problems travel as codes (OOP-03).
  issues(): InvoiceFormIssue[] {
    const issues: InvoiceFormIssue[] = [];
    if (this.plain.customerName.trim() === "") {
      issues.push({ field: "customerName", code: "blank" });
    } else if (this.plain.customerName.length > MAX_CUSTOMER_NAME_LENGTH) {
      issues.push({ field: "customerName", code: "too_long" });
    }
    if (!isFormStatus(this.plain.status)) {
      issues.push({ field: "status", code: "invalid" });
    }
    if (this.plain.total.trim() === "") {
      issues.push({ field: "total", code: "blank" });
    } else if (!isWholeNumber(this.plain.total)) {
      issues.push({ field: "total", code: "invalid" });
    }
    return issues;
  }

  // Built only after issues() is empty; the server still validates shape (BE-13, OOP-03).
  toPayload(): InvoiceFormPayload | null {
    if (this.issues().length > 0) return null;
    return {
      customerName: this.plain.customerName,
      status: this.plain.status,
      total: this.plain.total,
    };
  }

  toPlain(): InvoiceFormPlain {
    return {
      customerName: this.plain.customerName,
      status: this.plain.status,
      total: this.plain.total,
    };
  }
}
