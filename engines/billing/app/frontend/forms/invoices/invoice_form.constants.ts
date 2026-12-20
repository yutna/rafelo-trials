import type { InvoiceFormStatus } from "./invoice_form.types";

export const INVOICE_FORM_STATUSES = [
  "open",
  "paid",
  "cancelled",
] as const satisfies readonly InvoiceFormStatus[];

export const MAX_CUSTOMER_NAME_LENGTH = 80;
