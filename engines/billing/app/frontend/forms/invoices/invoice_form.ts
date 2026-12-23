import type {
  InvoiceCurrency,
  InvoiceFormIssue,
  InvoiceFormPayload,
  InvoiceFormPlain,
} from "./invoice_form.types";

const STATUSES = ["open", "paid", "cancelled"] as const;
const MAX_CUSTOMER_NAME_LENGTH = 80;

export class InvoiceForm {
  private constructor(
    private readonly plain: InvoiceFormPlain,
    private readonly currency: InvoiceCurrency,
  ) {}

  static fromPlain(plain: InvoiceFormPlain, currency: InvoiceCurrency): InvoiceForm {
    return new InvoiceForm({ ...plain }, { ...currency });
  }

  issues(): InvoiceFormIssue[] {
    const issues: InvoiceFormIssue[] = [];

    const customerName = this.plain.customerName.trim();
    if (customerName === "") {
      issues.push({ field: "customerName", code: "blank" });
    } else if (customerName.length > MAX_CUSTOMER_NAME_LENGTH) {
      issues.push({ field: "customerName", code: "too_long" });
    }

    const status = this.plain.status.trim();
    if (status === "") {
      issues.push({ field: "status", code: "blank" });
    } else if (!STATUSES.some((allowed) => allowed === status)) {
      issues.push({ field: "status", code: "invalid" });
    }

    const total = this.plain.total.trim();
    if (total === "") {
      issues.push({ field: "total", code: "blank" });
    } else if (this.minorUnits(total) === null) {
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
      status: this.plain.status.trim(),
      total: this.plain.total.trim(),
    };
  }

  private minorUnits(total: string): number | null {
    const exponent = this.currency.exponent;
    if (!Number.isInteger(exponent) || exponent < 0 || exponent > 4) return null;

    const match = /^(\d+)(?:\.(\d+))?$/.exec(total);
    if (!match) return null;

    const whole = match[1] ?? "";
    const fraction = match[2] ?? "";
    if (fraction.length > exponent) return null;

    const minor = Number(`${whole}${fraction.padEnd(exponent, "0")}`);
    return Number.isSafeInteger(minor) ? minor : null;
  }
}
