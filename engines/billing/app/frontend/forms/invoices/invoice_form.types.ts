export type InvoiceFormPlain = Readonly<{
  customerName: string;
  status: string;
  total: string;
}>;

export type InvoiceFormIssueField = "customerName" | "status" | "total";

export type InvoiceFormIssueCode = "blank" | "too_long" | "invalid";

export type InvoiceFormIssue = Readonly<{
  field: InvoiceFormIssueField;
  code: InvoiceFormIssueCode;
}>;

export type InvoiceFormPayload = Readonly<{
  customerName: string;
  status: string;
  total: string;
}>;
