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
        onChange={onCustomerNameChange}
        error={errors.customerName}
        isRequired
      />
      <div>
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
            className="mt-1 text-sm text-danger"
          >
            {errors.status}
          </p>
        ) : null}
      </div>
      <TextField
        testId="billing.invoices.form.total"
        label={t("invoices.total")}
        name="total"
        value={total}
        onChange={onTotalChange}
        error={errors.total}
        isRequired
      />
    </>
  );
}
