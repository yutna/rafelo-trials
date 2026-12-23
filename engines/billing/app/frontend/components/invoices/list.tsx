import { Button } from "@design_system/button";
import { EmptyState } from "@design_system/empty_state";
import { formatDate, formatMoney } from "@design_system/formatters";
import { useLocale } from "@design_system/i18n_provider";

import type { InvoiceListRow } from "./list.types";

type Labels = {
  number: string;
  customer: string;
  status: string;
  total: string;
  issuedOn: string;
  actions: string;
  delete: string;
};

export function InvoicesList({
  items,
  emptyLabel,
  labels,
  canDelete,
  onDelete,
}: {
  items: InvoiceListRow[];
  emptyLabel: string;
  labels: Labels;
  canDelete: boolean;
  onDelete?: (invoice: InvoiceListRow) => void;
}) {
  const { locale } = useLocale();

  if (items.length === 0) {
    return <EmptyState testId="billing.invoices.index.empty" title={emptyLabel} />;
  }

  return (
    <div className="mt-6 overflow-x-auto">
      <table className="w-full text-left" data-testid="billing.invoices.index.list">
        <thead>
          <tr className="border-b border-slate-200">
            <th
              scope="col"
              className="py-2 pr-4 font-medium"
              data-testid="billing.invoices.index.column.number"
            >
              {labels.number}
            </th>
            <th
              scope="col"
              className="py-2 pr-4 font-medium"
              data-testid="billing.invoices.index.column.customer_name"
            >
              {labels.customer}
            </th>
            <th
              scope="col"
              className="py-2 pr-4 font-medium"
              data-testid="billing.invoices.index.column.status"
            >
              {labels.status}
            </th>
            <th
              scope="col"
              className="py-2 pr-4 font-medium"
              data-testid="billing.invoices.index.column.total"
            >
              {labels.total}
            </th>
            <th
              scope="col"
              className="py-2 pr-4 font-medium"
              data-testid="billing.invoices.index.column.issued_on"
            >
              {labels.issuedOn}
            </th>
            {canDelete ? (
              <th
                scope="col"
                className="py-2 font-medium"
                data-testid="billing.invoices.index.column.actions"
              >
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
                className="py-2 pr-4"
                data-testid={`billing.invoices.index.row.${invoice.id}.number`}
              >
                {invoice.number}
              </td>
              <td
                className="py-2 pr-4"
                data-testid={`billing.invoices.index.row.${invoice.id}.customer_name`}
              >
                <span className="block">{invoice.customerName}</span>
                <span
                  className="block text-muted-foreground"
                  data-testid={`billing.invoices.index.row.${invoice.id}.customer_email`}
                >
                  {invoice.customerEmail}
                </span>
              </td>
              <td
                className="py-2 pr-4"
                data-testid={`billing.invoices.index.row.${invoice.id}.status`}
              >
                {invoice.status}
              </td>
              <td
                className="py-2 pr-4"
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
                className="py-2 pr-4"
                data-testid={`billing.invoices.index.row.${invoice.id}.issued_on`}
              >
                {formatDate(invoice.issuedOn, locale)}
              </td>
              {canDelete ? (
                <td className="py-2">
                  <Button
                    testId={`billing.invoices.index.row.${invoice.id}.delete`}
                    variant="danger"
                    onPress={() => onDelete?.(invoice)}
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
