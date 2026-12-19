import { useBillingTranslation } from "@billing/i18n";
import { Button } from "@design_system/button";
import { EmptyState } from "@design_system/empty_state";
import { formatDate, formatMoney } from "@design_system/formatters";
import { useLocale } from "@design_system/i18n_provider";
import { StatusBadge } from "@design_system/status_badge";

import type { InvoiceListRow } from "./list.types";

function statusTone(status: string) {
  if (status === "paid") return "success";
  if (status === "open" || status === "overdue") return "warning";
  return "neutral";
}

export function InvoicesList({
  items,
  emptyLabel,
  canDelete = false,
  deleteLabel = "",
  onDelete,
}: {
  items: InvoiceListRow[];
  emptyLabel: string;
  canDelete?: boolean;
  deleteLabel?: string;
  onDelete?: (invoice: InvoiceListRow) => void;
}) {
  const t = useBillingTranslation();
  const { locale, timeZone } = useLocale();

  if (items.length === 0) {
    return <EmptyState testId="billing.invoices.index.empty" title={emptyLabel} />;
  }

  const statusLabel = (status: string) => {
    const key = `invoices.statuses.${status}`;
    const translated = t(key);
    return translated === key ? status : translated;
  };

  return (
    <div className="mt-6 overflow-x-auto">
      <table className="w-full text-left text-sm" data-testid="billing.invoices.index.list">
        <thead>
          <tr className="border-b border-slate-200">
            <th scope="col" className="py-2 pr-4 font-medium">
              {t("invoices.number")}
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              {t("invoices.customer")}
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              {t("invoices.status")}
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              {t("invoices.total")}
            </th>
            <th scope="col" className="py-2 font-medium">
              {t("invoices.issued_on")}
            </th>
            {canDelete ? (
              <th scope="col" className="py-2 pl-4 font-medium">
                {t("invoices.actions")}
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {items.map((invoice) => (
            <tr key={invoice.id} data-testid={`billing.invoices.index.row.${invoice.id}`}>
              <td
                className="py-3 pr-4"
                data-testid={`billing.invoices.index.row.${invoice.id}.number`}
              >
                {invoice.number}
              </td>
              <td
                className="py-3 pr-4"
                data-testid={`billing.invoices.index.row.${invoice.id}.customer`}
              >
                <span className="block">{invoice.customerName}</span>
                <span
                  className="block text-muted-foreground"
                  data-testid={`billing.invoices.index.row.${invoice.id}.customer_email`}
                >
                  {invoice.customerEmail}
                </span>
              </td>
              <td className="py-3 pr-4">
                <StatusBadge
                  testId={`billing.invoices.index.row.${invoice.id}.status`}
                  label={statusLabel(invoice.status)}
                  tone={statusTone(invoice.status)}
                />
              </td>
              <td
                className="py-3 pr-4"
                data-testid={`billing.invoices.index.row.${invoice.id}.total`}
              >
                {formatMoney(
                  invoice.total.minor,
                  invoice.total.currency,
                  invoice.total.exponent,
                  locale,
                )}
              </td>
              <td className="py-3" data-testid={`billing.invoices.index.row.${invoice.id}.issued`}>
                {formatDate(invoice.issuedOn, locale, timeZone)}
              </td>
              {canDelete ? (
                <td className="py-3 pl-4">
                  <Button
                    testId={`billing.invoices.index.row.${invoice.id}.delete`}
                    variant="ghost"
                    className="text-danger"
                    onPress={() => onDelete?.(invoice)}
                  >
                    {deleteLabel}
                  </Button>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
