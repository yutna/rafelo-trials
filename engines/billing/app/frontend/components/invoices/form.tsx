import { useBillingTranslation } from "@billing/i18n";
import { Select } from "@design_system/select";
import { TextField } from "@design_system/text_field";

type Props = {
  customerName: string;
  status: string;
  total: string;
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
        testId="billing.invoices.form.customer"
        label={t("invoices.customer")}
        name="customerName"
        value={customerName}
        error={errors.customerName}
        onChange={onCustomerNameChange}
        isRequired
      />
      <Select
        testId="billing.invoices.form.status"
        label={t("invoices.status")}
        items={statusItems}
        selectedKey={status}
        error={errors.status}
        onSelectionChange={onStatusChange}
        isRequired
      />
      <div>
        <TextField
          testId="billing.invoices.form.total"
          label={t("invoices.total")}
          name="total"
          value={total}
          error={errors.total}
          onChange={onTotalChange}
          isRequired
        />
        <p className="mt-1 text-xs text-slate-600" data-testid="billing.invoices.form.total-hint">
          {t("invoices.total_hint")}
        </p>
      </div>
    </>
  );
}
