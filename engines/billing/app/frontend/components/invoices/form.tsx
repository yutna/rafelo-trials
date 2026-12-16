import { useBillingTranslation } from "@billing/i18n";
import { Select } from "@design_system/select";
import { TextField } from "@design_system/text_field";

type Props = {
  customerName: string;
  status: string;
  total: string;
  currency: string;
  baseError?: string;
  errors: Record<string, string>;
  onCustomerNameChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onTotalChange: (value: string) => void;
};

export function InvoiceFormFields({
  customerName,
  status,
  total,
  currency,
  baseError,
  errors,
  onCustomerNameChange,
  onStatusChange,
  onTotalChange,
}: Props) {
  const t = useBillingTranslation();
  const statusItems = [
    { id: "open", label: t("invoices.statuses.open") },
    { id: "paid", label: t("invoices.statuses.paid") },
    { id: "cancelled", label: t("invoices.statuses.cancelled") },
  ];

  return (
    <>
      {baseError ? (
        <p
          role="alert"
          data-testid="billing.invoices.form.base-error"
          data-error-summary
          tabIndex={-1}
          className="text-danger"
        >
          {baseError}
        </p>
      ) : null}
      <TextField
        testId="billing.invoices.form.customer_name"
        label={t("invoices.customer_name")}
        name="customerName"
        value={customerName}
        onChange={onCustomerNameChange}
        error={errors.customerName}
        isRequired
      />
      <Select
        testId="billing.invoices.form.status"
        label={t("invoices.status")}
        items={statusItems}
        selectedKey={status}
        onSelectionChange={onStatusChange}
      />
      {errors.status ? (
        <p
          role="alert"
          data-testid="billing.invoices.form.status.error"
          data-error-summary
          tabIndex={-1}
          className="text-danger"
        >
          {errors.status}
        </p>
      ) : null}
      <TextField
        testId="billing.invoices.form.total"
        label={t("invoices.total_with_currency", { currency })}
        name="total"
        value={total}
        onChange={onTotalChange}
        error={errors.total}
        isRequired
      />
    </>
  );
}
