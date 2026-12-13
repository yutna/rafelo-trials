import type { InvoiceFormIssue } from "@billing/forms/invoices/invoice_form.types";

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

export function issueMessageKey(issue: InvoiceFormIssue): string {
  return `invoices.form.errors.${issue.field}_${issue.code}`;
}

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
        testId="billing.invoices.form.customer-name"
        label={t("invoices.customer_name")}
        name="customerName"
        value={customerName}
        onChange={onCustomerNameChange}
        error={errors.customerName}
        isRequired
      />
      <div
        data-testid="billing.invoices.form.status.field"
        aria-invalid={errors.status ? true : undefined}
        tabIndex={errors.status ? -1 : undefined}
        className="block text-sm font-medium text-slate-700"
      >
        <Select
          testId="billing.invoices.form.status"
          label={t("invoices.status")}
          items={statusItems}
          selectedKey={status}
          onSelectionChange={onStatusChange}
        />
        {errors.status ? (
          <p data-testid="billing.invoices.form.status.error" className="mt-1 text-danger">
            {errors.status}
          </p>
        ) : null}
      </div>
      <TextField
        testId="billing.invoices.form.total"
        label={t("invoices.total_amount")}
        name="total"
        value={total}
        onChange={onTotalChange}
        error={errors.total ?? errors.totalMinor}
        isRequired
      />
    </>
  );
}
