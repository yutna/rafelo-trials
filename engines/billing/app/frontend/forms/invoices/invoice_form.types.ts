export type InvoiceCurrency = {
  readonly code: string;
  readonly exponent: number;
};

export type InvoiceFormPlain = {
  readonly customerName: string;
  readonly status: string;
  readonly total: string;
};

export type InvoiceFormIssue = {
  readonly field: "customerName" | "status" | "total";
  readonly code: "blank" | "too_long" | "invalid";
};

export type InvoiceFormPayload = {
  readonly customerName: string;
  readonly status: string;
  readonly total: string;
};
