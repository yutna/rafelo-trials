import { Button } from "@design_system/button";
import { EmptyState } from "@design_system/empty_state";
import { formatDate, formatMoney } from "@design_system/formatters";
import { useLocale } from "@design_system/i18n_provider";

import type { InvoiceListLabels, InvoiceListRow } from "./list.types";

export function InvoicesList({
  items,
  emptyLabel,
  labels,
  canDelete,
  onDelete,
}: {
  items: InvoiceListRow[];
  emptyLabel: string;
  labels: InvoiceListLabels;
  canDelete: boolean;
  onDelete: (invoice: InvoiceListRow) => void;
}) {
  const { locale, timeZone } = useLocale();

  if (items.length === 0) {
    return <EmptyState testId="billing.invoices.index.empty" title={emptyLabel} />;
  }

  return (
    <div className="mt-6 overflow-x-auto">
      <table className="w-full text-left" data-testid="billing.invoices.index.list">
        <thead>
          <tr className="border-b border-slate-200">
            <th scope="col" className="py-2 pr-4 text-sm font-medium">
              {labels.number}
            </th>
            <th scope="col" className="py-2 pr-4 text-sm font-medium">
              {labels.customer}
            </th>
            <th scope="col" className="py-2 pr-4 text-sm font-medium">
              {labels.status}
            </th>
            <th scope="col" className="py-2 pr-4 text-sm font-medium">
              {labels.total}
            </th>
            <th scope="col" className="py-2 text-sm font-medium">
              {labels.issuedOn}
            </th>
            {canDelete ? (
              <th scope="col" className="py-2 text-sm font-medium">
                {labels.actions}
              </th>
            ) : null}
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
                <div>{invoice.customerName}</div>
                <div
                  data-testid={`billing.invoices.index.row.${invoice.id}.customer_email`}
                  className="text-sm text-muted-foreground"
                >
                  {invoice.customerEmail}
                </div>
              </td>
              <td
                data-testid={`billing.invoices.index.row.${invoice.id}.status`}
                className="py-2 pr-4"
              >
                {labels.statuses[invoice.status]}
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
              {canDelete ? (
                <td className="py-2">
                  <Button
                    testId={`billing.invoices.index.row.${invoice.id}.delete`}
                    variant="ghost"
                    className="text-danger"
                    onPress={() => onDelete(invoice)}
                  >
                    {labels.delete}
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
