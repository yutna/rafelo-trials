import { Button } from "@design_system/button";
import { EmptyState } from "@design_system/empty_state";
import { formatDate, formatMoney } from "@design_system/formatters";
import { useLocale } from "@design_system/i18n_provider";

import type { InvoiceListRow, InvoiceStatus } from "./list.types";

type ColumnLabels = {
  number: string;
  customer: string;
  status: string;
  total: string;
  issuedOn: string;
  actions: string;
};

export function InvoicesList({
  items,
  emptyLabel,
  columns,
  statusLabels,
  deleteLabel,
  onDelete,
  pendingId = null,
}: {
  items: InvoiceListRow[];
  emptyLabel: string;
  columns: ColumnLabels;
  statusLabels: Record<InvoiceStatus, string>;
  deleteLabel: string;
  onDelete: (id: string) => void;
  pendingId?: string | null;
}) {
  const { locale, timeZone } = useLocale();

  if (items.length === 0) {
    return <EmptyState testId="billing.invoices.index.empty" title={emptyLabel} />;
  }

  const hasActions = items.some((invoice) => invoice.deleteHref !== null);

  return (
    <table className="mt-6 w-full text-left" data-testid="billing.invoices.index.list">
      <thead>
        <tr>
          <th scope="col">{columns.number}</th>
          <th scope="col">{columns.customer}</th>
          <th scope="col">{columns.status}</th>
          <th scope="col">{columns.total}</th>
          <th scope="col">{columns.issuedOn}</th>
          {hasActions ? <th scope="col">{columns.actions}</th> : null}
        </tr>
      </thead>
      <tbody>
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
              {statusLabels[invoice.status]}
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
            {hasActions ? (
              <td>
                {invoice.deleteHref ? (
                  <Button
                    testId={`billing.invoices.index.row.${invoice.id}.delete`}
                    variant="ghost"
                    isDisabled={pendingId === invoice.id}
                    onPress={() => onDelete(invoice.id)}
                  >
                    {deleteLabel}
                  </Button>
                ) : null}
              </td>
            ) : null}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
