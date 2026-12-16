import { INVOICE_STATUSES } from "@billing/forms/invoices/invoice_form";
import { useBillingTranslation } from "@billing/i18n";
import { Select } from "@design_system/select";
import { TextField } from "@design_system/text_field";

const STATUS_LABEL_KEYS = {
  open: "invoices.statuses.open",
  paid: "invoices.statuses.paid",
  cancelled: "invoices.statuses.cancelled",
} as const;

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

export function InvoicesFormFields({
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
  const statusItems = INVOICE_STATUSES.map((value) => ({
    id: value,
    label: t(STATUS_LABEL_KEYS[value]),
  }));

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
        error={errors.status}
        isRequired
      />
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
