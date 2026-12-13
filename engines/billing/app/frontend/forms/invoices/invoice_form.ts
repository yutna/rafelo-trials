import type { InvoiceFormIssue, InvoiceFormPayload, InvoiceFormPlain } from "./invoice_form.types";

const STATUSES = ["open", "paid", "cancelled"] as const;
const TOTAL_PATTERN = /^(\d+)(?:\.(\d{1,2}))?$/;
const CUSTOMER_NAME_MAX = 80;

export function initialInvoiceForm(initial?: Partial<InvoiceFormPlain>): InvoiceFormPlain {
  return {
    customerName: initial?.customerName ?? "",
    status: initial?.status ?? "open",
    total: initial?.total ?? "",
  };
}

function totalMinor(total: string): number | null {
  const match = TOTAL_PATTERN.exec(total.trim());
  if (!match) return null;

  const minor = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(minor) ? minor : null;
}

export class InvoiceForm {
  private constructor(readonly plain: InvoiceFormPlain) {}

  static blank(): InvoiceForm {
    return new InvoiceForm(initialInvoiceForm());
  }

  static fromPlain(plain: InvoiceFormPlain): InvoiceForm {
    return new InvoiceForm({ ...plain });
  }

  withCustomerName(customerName: string): InvoiceForm {
    return new InvoiceForm({ ...this.plain, customerName });
  }

  withStatus(status: string): InvoiceForm {
    return new InvoiceForm({ ...this.plain, status });
  }

  withTotal(total: string): InvoiceForm {
    return new InvoiceForm({ ...this.plain, total });
  }

  issues(): InvoiceFormIssue[] {
    const issues: InvoiceFormIssue[] = [];
    const customerName = this.plain.customerName.trim();
    if (customerName.length === 0) {
      issues.push({ field: "customerName", code: "blank" });
    } else if (customerName.length > CUSTOMER_NAME_MAX) {
      issues.push({ field: "customerName", code: "too_long" });
    }

    if (!(STATUSES as readonly string[]).includes(this.plain.status)) {
      issues.push({ field: "status", code: "invalid" });
    }

    const total = this.plain.total.trim();
    if (total.length === 0) {
      issues.push({ field: "total", code: "blank" });
    } else {
      const minor = totalMinor(total);
      if (minor === null) {
        issues.push({ field: "total", code: "invalid" });
      } else if (minor <= 0) {
        issues.push({ field: "total", code: "not_positive" });
      }
    }

    return issues;
  }

  toPayload(): InvoiceFormPayload | null {
    if (this.issues().length > 0) return null;

    return {
      customerName: this.plain.customerName.trim(),
      status: this.plain.status,
      totalMinor: totalMinor(this.plain.total) as number,
    };
  }

  toPlain(): InvoiceFormPlain {
    return { ...this.plain };
  }
}
