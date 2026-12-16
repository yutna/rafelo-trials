export type InvoiceStatus = "open" | "paid" | "cancelled";

export type InvoiceFormPlain = {
  readonly customerName: string;
  readonly status: string;
  readonly total: string;
};

export type InvoiceFormPayload = {
  readonly customerName: string;
  readonly status: string;
  readonly total: string;
};

export type InvoiceFormIssue = {
  readonly field: "customerName" | "status" | "total";
  readonly code: "blank" | "too_long" | "invalid";
};
