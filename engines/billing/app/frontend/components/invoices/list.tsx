import { Button } from "@design_system/button";
import { EmptyState } from "@design_system/empty_state";
import { formatDate, formatMoney } from "@design_system/formatters";
import { useLocale } from "@design_system/i18n_provider";

import type { InvoiceListLabels, InvoiceListRow } from "./list.types";

export function InvoicesList({
  items,
  labels,
  canDelete,
  onDelete,
}: {
  items: InvoiceListRow[];
  labels: InvoiceListLabels;
  canDelete: boolean;
  onDelete: (invoice: InvoiceListRow) => void;
}) {
  const { locale, timeZone } = useLocale();

  if (items.length === 0) {
    return <EmptyState testId="billing.invoices.index.empty" title={labels.empty} />;
  }

  return (
    <table className="mt-6 w-full text-left" data-testid="billing.invoices.index.list">
      <thead>
        <tr className="border-b border-slate-200">
          <th scope="col" className="py-2 font-medium">
            {labels.number}
          </th>
          <th scope="col" className="py-2 font-medium">
            {labels.customer}
          </th>
          <th scope="col" className="py-2 font-medium">
            {labels.status}
          </th>
          <th scope="col" className="py-2 font-medium">
            {labels.total}
          </th>
          <th scope="col" className="py-2 font-medium">
            {labels.issuedOn}
          </th>
          {canDelete ? (
            <th scope="col" className="py-2 font-medium">
              {labels.actions}
            </th>
          ) : null}
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-200">
        {items.map((invoice) => (
          <tr key={invoice.id} data-testid={`billing.invoices.index.row.${invoice.id}`}>
            <td data-testid={`billing.invoices.index.row.${invoice.id}.number`}>
              {invoice.number}
            </td>
            <td data-testid={`billing.invoices.index.row.${invoice.id}.customer`}>
              <div className="flex flex-col">
                <span>{invoice.customerName}</span>
                <span
                  data-testid={`billing.invoices.index.row.${invoice.id}.customer_email`}
                  className="text-sm text-muted-foreground"
                >
                  {invoice.customerEmail}
                </span>
              </div>
            </td>
            <td data-testid={`billing.invoices.index.row.${invoice.id}.status`}>
              {labels.statuses[invoice.status] ?? invoice.status}
            </td>
            <td data-testid={`billing.invoices.index.row.${invoice.id}.total`}>
              {formatMoney(
                invoice.total.minor,
                invoice.total.currency,
                invoice.total.exponent,
                locale,
              )}
            </td>
            <td data-testid={`billing.invoices.index.row.${invoice.id}.issued-on`}>
              {formatDate(invoice.issuedOn, locale, timeZone)}
            </td>
            {canDelete ? (
              <td>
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
  );
}
