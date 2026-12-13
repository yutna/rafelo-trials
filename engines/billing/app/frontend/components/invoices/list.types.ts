import type { Href } from "@design_system/safe_url";

export type InvoiceStatus = "draft" | "issued" | "paid" | "void" | "open" | "cancelled";

export type InvoiceListRow = {
  id: string;
  number: string;
  customerName: string;
  customerEmail: string;
  status: InvoiceStatus;
  total: { minor: number; currency: string; exponent: number };
  issuedOn: string;
  deleteHref: Href;
};
