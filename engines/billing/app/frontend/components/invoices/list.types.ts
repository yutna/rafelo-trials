export type InvoiceStatus = "draft" | "issued" | "open" | "paid" | "cancelled" | "void";

export type InvoiceListRow = {
  id: string;
  number: string;
  customerName: string;
  customerEmail: string;
  status: InvoiceStatus;
  total: { minor: number; currency: string; exponent: number };
  issuedOn: string;
  deleteHref: string;
};

export type InvoiceListLabels = {
  number: string;
  customer: string;
  status: string;
  total: string;
  issuedOn: string;
  statuses: Record<InvoiceStatus, string>;
  actions: string;
  delete: string;
};
