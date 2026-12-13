export type InvoiceFormPlain = Readonly<{
  customerName: string;
  status: string;
  total: string;
}>;

export type InvoiceFormField = "customerName" | "status" | "total";

export type InvoiceFormIssue = Readonly<{
  field: InvoiceFormField;
  code: "blank" | "too_long" | "invalid" | "not_positive";
}>;

export type InvoiceFormPayload = Readonly<{
  customerName: string;
  status: string;
  totalMinor: number;
}>;
