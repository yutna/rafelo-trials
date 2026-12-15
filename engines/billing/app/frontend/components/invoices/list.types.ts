export type InvoiceRow = {
  id: string;
  number: string;
  status: "draft" | "issued" | "paid" | "void";
  total: { minor: number; currency: string; exponent: number };
  issuedOn: string;
};
