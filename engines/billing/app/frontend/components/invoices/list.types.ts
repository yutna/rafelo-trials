import type { Href } from "@design_system/public";

export type InvoiceListRow = {
  id: string;
  number: string;
  customerName: string;
  customerEmail: string;
  status: string;
  total: { minor: number; currency: string; exponent: number };
  issuedOn: string;
  deleteHref: Href;
};

export type InvoiceDeleteTarget = Pick<InvoiceListRow, "id" | "number" | "deleteHref">;
