import { DomainError } from "@core/domain/domain_error";

import type {
  InvoiceFormIssue,
  InvoiceFormPayload,
  InvoiceFormPlain,
  InvoiceFormStatus,
} from "./invoice_form.types";

import { INVOICE_FORM_STATUSES, MAX_CUSTOMER_NAME_LENGTH } from "./invoice_form.constants";

const isFormStatus = (value: string): value is InvoiceFormStatus =>
  (INVOICE_FORM_STATUSES as readonly string[]).includes(value);

const totalPattern = (exponent: number): RegExp =>
  exponent === 0 ? /^\d+$/ : new RegExp(`^\\d+(?:\\.\\d{1,${exponent}})?$`);

export class InvoiceForm {
  private constructor(private readonly fields: InvoiceFormPlain) {}

  static fromPlain(plain: InvoiceFormPlain): InvoiceForm {
    return new InvoiceForm({
      customerName: plain.customerName,
      status: plain.status,
      total: plain.total,
      currency: { code: plain.currency.code, exponent: plain.currency.exponent },
    });
  }

  // Input from a person is kept raw; problems travel as codes (OOP-03).
  issues(): InvoiceFormIssue[] {
    const issues: InvoiceFormIssue[] = [];
    if (this.fields.customerName.trim() === "") {
      issues.push({ field: "customerName", code: "blank" });
    } else if (this.fields.customerName.length > MAX_CUSTOMER_NAME_LENGTH) {
      issues.push({ field: "customerName", code: "too_long" });
    }
    if (!isFormStatus(this.fields.status)) {
      issues.push({
        field: "status",
        code: this.fields.status.trim() === "" ? "blank" : "invalid",
      });
    }
    if (this.fields.total.trim() === "") {
      issues.push({ field: "total", code: "blank" });
    } else if (!totalPattern(this.fields.currency.exponent).test(this.fields.total)) {
      issues.push({ field: "total", code: "invalid" });
    }
    return issues;
  }

  // Built only after issues() is empty; the server still validates shape (BE-13, OOP-03).
  payload(): InvoiceFormPayload {
    if (this.issues().length > 0) throw new DomainError("invoice_form.invalid");
    return {
      customerName: this.fields.customerName,
      status: this.fields.status,
      total: this.fields.total,
    };
  }

  toPlain(): InvoiceFormPlain {
    return {
      customerName: this.fields.customerName,
      status: this.fields.status,
      total: this.fields.total,
      currency: { code: this.fields.currency.code, exponent: this.fields.currency.exponent },
    };
  }
}
