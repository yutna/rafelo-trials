export type InvoiceFormValues = Readonly<{
  customerName: string;
  status: string;
  total: string;
}>;

export function initialInvoiceForm(): InvoiceFormValues {
  return {
    customerName: "",
    status: "open",
    total: "",
  };
}

export function invoiceFormPayload(values: InvoiceFormValues) {
  return {
    customerName: values.customerName,
    status: values.status,
    total: values.total,
  };
}
