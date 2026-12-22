export type InvoiceFormStatus = "open" | "paid" | "cancelled";

export type InvoiceFormPlain = Readonly<{
  customerName: string;
  status: string;
  total: string;
}>;

export type InvoiceFormField = "customerName" | "status" | "total";

export type InvoiceFormIssueCode = "blank" | "too_long" | "invalid";

export type InvoiceFormIssue = Readonly<{ field: InvoiceFormField; code: InvoiceFormIssueCode }>;

export type InvoiceFormPayload = Readonly<{
  customerName: string;
  status: string;
  total: string;
}>;
