import { EmptyState } from "@design_system/empty_state";
import { formatDate, formatMoney } from "@design_system/formatters";
import { useLocale } from "@design_system/i18n_provider";

import type { InvoiceRow } from "./list.types";

export function InvoicesList({
  items,
  emptyLabel,
  statusLabels,
}: {
  items: InvoiceRow[];
  emptyLabel: string;
  statusLabels: Record<string, string>;
}) {
  const { locale } = useLocale();

  if (items.length === 0) {
    return <EmptyState testId="billing.invoices.index.empty" title={emptyLabel} />;
  }

  return (
    <ul className="mt-4 divide-y divide-slate-200" data-testid="billing.invoices.index.list">
      {items.map((invoice) => (
        <li
          key={invoice.id}
          data-testid={`billing.invoices.index.row.${invoice.id}`}
          className="flex flex-wrap items-center justify-between gap-2 py-3"
        >
          <span className="font-medium">{invoice.number}</span>
          <span>{statusLabels[invoice.status] ?? invoice.status}</span>
          <span>{formatDate(invoice.issuedOn, locale)}</span>
          <span>
            {formatMoney(
              invoice.total.minor,
              invoice.total.currency,
              invoice.total.exponent,
              locale,
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
