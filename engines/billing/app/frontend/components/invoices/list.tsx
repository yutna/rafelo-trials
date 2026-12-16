import { useBillingTranslation } from "@billing/i18n";
import { EmptyState } from "@design_system/empty_state";
import { formatDate, formatMoney } from "@design_system/formatters";
import { useLocale } from "@design_system/i18n_provider";
import { StatusBadge } from "@design_system/status_badge";

import type { InvoiceListRow, InvoiceStatus } from "./list.types";

const STATUS_TONES: Record<InvoiceStatus, "neutral" | "success" | "warning"> = {
  draft: "neutral",
  issued: "warning",
  paid: "success",
  void: "neutral",
};

export function InvoicesList({
  items,
  emptyLabel,
}: {
  items: InvoiceListRow[];
  emptyLabel: string;
}) {
  const { locale, timeZone } = useLocale();
  const t = useBillingTranslation();

  if (items.length === 0) {
    return <EmptyState testId="billing.invoices.index.empty" title={emptyLabel} />;
  }

  return (
    <div className="mt-6 overflow-x-auto">
      <table className="w-full text-left" data-testid="billing.invoices.index.list">
        <thead>
          <tr className="border-b border-slate-200">
            <th scope="col" className="py-2 pr-4 text-sm font-medium">
              {t("invoices.number")}
            </th>
            <th scope="col" className="py-2 pr-4 text-sm font-medium">
              {t("invoices.customer")}
            </th>
            <th scope="col" className="py-2 pr-4 text-sm font-medium">
              {t("invoices.status")}
            </th>
            <th scope="col" className="py-2 pr-4 text-sm font-medium">
              {t("invoices.total")}
            </th>
            <th scope="col" className="py-2 text-sm font-medium">
              {t("invoices.issued_on")}
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((invoice) => (
            <tr
              key={invoice.id}
              data-testid={`billing.invoices.index.row.${invoice.id}`}
              className="border-b border-slate-100"
            >
              <td
                data-testid={`billing.invoices.index.row.${invoice.id}.number`}
                className="py-2 pr-4"
              >
                {invoice.number}
              </td>
              <td
                data-testid={`billing.invoices.index.row.${invoice.id}.customer`}
                className="py-2 pr-4"
              >
                {invoice.customerName}
              </td>
              <td
                data-testid={`billing.invoices.index.row.${invoice.id}.status`}
                className="py-2 pr-4"
              >
                <StatusBadge
                  testId={`billing.invoices.index.row.${invoice.id}.status.badge`}
                  tone={STATUS_TONES[invoice.status]}
                  label={t(`invoices.statuses.${invoice.status}`)}
                />
              </td>
              <td
                data-testid={`billing.invoices.index.row.${invoice.id}.total`}
                className="py-2 pr-4"
              >
                {formatMoney(
                  invoice.total.minor,
                  invoice.total.currency,
                  invoice.total.exponent,
                  locale,
                )}
              </td>
              <td
                data-testid={`billing.invoices.index.row.${invoice.id}.issued_on`}
                className="py-2"
              >
                {formatDate(invoice.issuedOn, locale, timeZone)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
