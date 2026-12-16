export type InvoiceListRow = {
  id: string;
  number: string;
  customerName: string;
  status: string;
  total: { minor: number; currency: string; exponent: number };
  issuedOn: string;
};

export type InvoiceListLabels = {
  number: string;
  customerName: string;
  status: string;
  total: string;
  issuedOn: string;
};
