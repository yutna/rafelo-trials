import { useBillingTranslation } from "@billing/i18n";
import { Select } from "@design_system/select";
import { TextField } from "@design_system/text_field";

type Props = {
  customerName: string;
  status: string;
  total: string;
  statusOptions: { id: string; label: string }[];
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
  statusOptions,
  baseError,
  errors,
  onCustomerNameChange,
  onStatusChange,
  onTotalChange,
}: Props) {
  const t = useBillingTranslation();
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
        onChange={onCustomerNameChange}
        error={errors.customerName}
        isRequired
      />
      <Select
        testId="billing.invoices.form.status"
        label={t("invoices.status")}
        items={statusOptions}
        selectedKey={status}
        onSelectionChange={onStatusChange}
        error={errors.status}
        isRequired
      />
      <div>
        <TextField
          testId="billing.invoices.form.total"
          label={t("invoices.total")}
          name="total"
          value={total}
          onChange={onTotalChange}
          error={errors.total}
          isRequired
        />
        <p className="mt-1 text-xs text-slate-500" data-testid="billing.invoices.form.total.hint">
          {t("invoices.total_hint")}
        </p>
      </div>
    </>
  );
}
