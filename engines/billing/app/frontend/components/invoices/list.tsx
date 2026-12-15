import { Button } from "@design_system/button";
import { EmptyState } from "@design_system/empty_state";
import { formatDate, formatMoney } from "@design_system/formatters";
import { useLocale } from "@design_system/i18n_provider";

import type { InvoiceListLabels, InvoiceListRow } from "./list.types";

export function InvoicesList({
  items,
  emptyLabel,
  caption,
  labels,
  canDelete,
  onDelete,
}: {
  items: InvoiceListRow[];
  emptyLabel: string;
  caption: string;
  labels: InvoiceListLabels;
  canDelete: boolean;
  onDelete: (invoice: InvoiceListRow) => void;
}) {
  const { locale, timeZone } = useLocale();

  if (items.length === 0) {
    return <EmptyState testId="billing.invoices.index.empty" title={emptyLabel} />;
  }

  return (
    <table className="mt-4 w-full text-left text-sm" data-testid="billing.invoices.index.table">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col" className="border-b px-2 py-2">
            {labels.number}
          </th>
          <th scope="col" className="border-b px-2 py-2">
            {labels.customer}
          </th>
          <th scope="col" className="border-b px-2 py-2">
            {labels.status}
          </th>
          <th scope="col" className="border-b px-2 py-2">
            {labels.total}
          </th>
          <th scope="col" className="border-b px-2 py-2">
            {labels.issuedOn}
          </th>
          {canDelete ? (
            <th scope="col" className="border-b px-2 py-2">
              {labels.actions}
            </th>
          ) : null}
        </tr>
      </thead>
      <tbody>
        {items.map((invoice) => (
          <tr key={invoice.id} data-testid={`billing.invoices.index.row.${invoice.id}`}>
            <td
              className="border-b px-2 py-2"
              data-testid={`billing.invoices.index.row.${invoice.id}.number`}
            >
              {invoice.number}
            </td>
            <td
              className="border-b px-2 py-2"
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
            <td
              className="border-b px-2 py-2"
              data-testid={`billing.invoices.index.row.${invoice.id}.status`}
            >
              {invoice.status}
            </td>
            <td
              className="border-b px-2 py-2"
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
              className="border-b px-2 py-2"
              data-testid={`billing.invoices.index.row.${invoice.id}.issued-on`}
            >
              {formatDate(invoice.issuedOn, locale, timeZone)}
            </td>
            {canDelete ? (
              <td className="border-b px-2 py-2">
                <Button
                  testId={`billing.invoices.index.row.${invoice.id}.delete`}
                  variant="danger"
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
