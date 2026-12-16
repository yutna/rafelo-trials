export type InvoiceFormPlain = Readonly<{
  customerName: string;
  status: string;
  total: string;
}>;

export type InvoiceFormIssue =
  | { readonly field: "customerName"; readonly code: "blank" | "too_long" }
  | { readonly field: "status"; readonly code: "invalid" }
  | { readonly field: "total"; readonly code: "blank" | "invalid" };
