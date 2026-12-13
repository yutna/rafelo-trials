import { useBillingTranslation } from "@billing/i18n";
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
        label={t("invoices.customer_name")}
        name="customerName"
        value={customerName}
        error={errors.customerName}
        onChange={onCustomerNameChange}
        isRequired
      />
      <div>
        <TextField
          testId="billing.invoices.form.status"
          label={t("invoices.status")}
          name="status"
          value={status}
          error={errors.status}
          onChange={onStatusChange}
          isRequired
        />
        <p className="mt-1 text-xs text-slate-500" data-testid="billing.invoices.form.status-hint">
          {t("invoices.status_hint")}
        </p>
      </div>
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
        <p className="mt-1 text-xs text-slate-500" data-testid="billing.invoices.form.total-hint">
          {t("invoices.total_hint")}
        </p>
      </div>
    </>
  );
}
