import { Button } from "@design_system/button";
import { EmptyState } from "@design_system/empty_state";
import { formatDate, formatMoney } from "@design_system/formatters";
import { useLocale } from "@design_system/i18n_provider";

import type { InvoiceListRow, InvoiceStatus } from "./list.types";

type Labels = {
  caption: string;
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
  labels,
  statusLabels,
  canDelete,
  deleteLabel,
  onDelete,
}: {
  items: InvoiceListRow[];
  emptyLabel: string;
  labels: Labels;
  statusLabels: Record<InvoiceStatus, string>;
  canDelete: boolean;
  deleteLabel: string;
  onDelete: (invoice: InvoiceListRow) => void;
}) {
  const { locale } = useLocale();

  if (items.length === 0) {
    return <EmptyState testId="billing.invoices.index.empty" title={emptyLabel} />;
  }

  return (
    <table data-testid="billing.invoices.index.list" className="mt-6 w-full text-left text-sm">
      <caption className="sr-only">{labels.caption}</caption>
      <thead>
        <tr>
          <th
            scope="col"
            data-testid="billing.invoices.index.header.number"
            className="border-b px-2 py-2"
          >
            {labels.number}
          </th>
          <th
            scope="col"
            data-testid="billing.invoices.index.header.customer"
            className="border-b px-2 py-2"
          >
            {labels.customer}
          </th>
          <th
            scope="col"
            data-testid="billing.invoices.index.header.status"
            className="border-b px-2 py-2"
          >
            {labels.status}
          </th>
          <th
            scope="col"
            data-testid="billing.invoices.index.header.total"
            className="border-b px-2 py-2"
          >
            {labels.total}
          </th>
          <th
            scope="col"
            data-testid="billing.invoices.index.header.issued-on"
            className="border-b px-2 py-2"
          >
            {labels.issuedOn}
          </th>
          {canDelete ? (
            <th
              scope="col"
              data-testid="billing.invoices.index.header.actions"
              className="border-b px-2 py-2"
            >
              {labels.actions}
            </th>
          ) : null}
        </tr>
      </thead>
      <tbody>
        {items.map((invoice) => (
          <tr key={invoice.id} data-testid={`billing.invoices.index.row.${invoice.id}`}>
            <td
              data-testid={`billing.invoices.index.row.${invoice.id}.number`}
              className="border-b px-2 py-2"
            >
              {invoice.number}
            </td>
            <td
              data-testid={`billing.invoices.index.row.${invoice.id}.customer`}
              className="border-b px-2 py-2"
            >
              <span className="block">{invoice.customerName}</span>
              <span
                data-testid={`billing.invoices.index.row.${invoice.id}.customer-email`}
                className="block text-muted-foreground"
              >
                {invoice.customerEmail}
              </span>
            </td>
            <td
              data-testid={`billing.invoices.index.row.${invoice.id}.status`}
              className="border-b px-2 py-2"
            >
              {statusLabels[invoice.status]}
            </td>
            <td
              data-testid={`billing.invoices.index.row.${invoice.id}.total`}
              className="border-b px-2 py-2"
            >
              {formatMoney(
                invoice.total.minor,
                invoice.total.currency,
                invoice.total.exponent,
                locale,
              )}
            </td>
            <td
              data-testid={`billing.invoices.index.row.${invoice.id}.issued-on`}
              className="border-b px-2 py-2"
            >
              {formatDate(invoice.issuedOn, locale)}
            </td>
            {canDelete ? (
              <td className="border-b px-2 py-2">
                <Button
                  testId={`billing.invoices.index.row.${invoice.id}.delete`}
                  variant="ghost"
                  onPress={() => onDelete(invoice)}
                >
                  {deleteLabel}
                </Button>
              </td>
            ) : null}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
