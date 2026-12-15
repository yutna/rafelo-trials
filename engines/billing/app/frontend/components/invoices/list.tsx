import { useBillingTranslation } from "@billing/i18n";
import { Badge } from "@design_system/badge";
import { Button } from "@design_system/button";
import { EmptyState } from "@design_system/empty_state";
import { formatDate, formatMoney } from "@design_system/formatters";
import { useLocale } from "@design_system/i18n_provider";

import type { InvoiceListRow } from "./list.types";

const STATUS_TONES: Record<InvoiceListRow["status"], "neutral" | "success" | "warning"> = {
  draft: "neutral",
  issued: "warning",
  paid: "success",
  void: "neutral",
  open: "warning",
  cancelled: "neutral",
};

export function InvoicesList({
  items,
  emptyLabel,
  canDelete = false,
  onDelete,
}: {
  items: InvoiceListRow[];
  emptyLabel: string;
  canDelete?: boolean;
  onDelete?: (invoice: InvoiceListRow) => void;
}) {
  const { locale, timeZone } = useLocale();
  const t = useBillingTranslation();

  if (items.length === 0) {
    return <EmptyState testId="billing.invoices.index.empty" title={emptyLabel} />;
  }

  return (
    <div className="mt-6 overflow-x-auto">
      <table className="w-full text-left" data-testid="billing.invoices.index.list">
        <caption className="sr-only">{t("invoices.title")}</caption>
        <thead>
          <tr>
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
            <th scope="col" className="py-2 pr-4 font-medium">
              {t("invoices.issued_on")}
            </th>
            {canDelete ? (
              <th scope="col" className="py-2 font-medium">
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
                <div>{invoice.customerName}</div>
                <div
                  className="text-muted-foreground"
                  data-testid={`billing.invoices.index.row.${invoice.id}.customer_email`}
                >
                  {invoice.customerEmail}
                </div>
              </td>
              <td className="py-3 pr-4">
                <Badge
                  testId={`billing.invoices.index.row.${invoice.id}.status`}
                  label={t(`invoices.statuses.${invoice.status}`)}
                  tone={STATUS_TONES[invoice.status]}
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
              <td
                className="py-3 pr-4"
                data-testid={`billing.invoices.index.row.${invoice.id}.issued_on`}
              >
                {formatDate(invoice.issuedOn, locale, timeZone)}
              </td>
              {canDelete ? (
                <td className="py-3">
                  <Button
                    testId={`billing.invoices.index.row.${invoice.id}.delete`}
                    variant="secondary"
                    onPress={() => onDelete?.(invoice)}
                  >
                    {t("invoices.delete")}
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
