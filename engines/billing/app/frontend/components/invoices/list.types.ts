export type InvoiceListRow = {
  id: string;
  number: string;
  customerName: string;
  customerEmail: string;
  status: "draft" | "issued" | "paid" | "void" | "open" | "cancelled";
  total: { minor: number; currency: string; exponent: number };
  issuedOn: string;
  deleteHref: string;
};
