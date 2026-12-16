import { useBillingTranslation } from "@billing/i18n";
import { EmptyState } from "@design_system/empty_state";
import { formatMoney } from "@design_system/formatters";
import { useLocale } from "@design_system/i18n_provider";

import type { InvoiceListRow } from "./list.types";

export function InvoicesList({
  items,
  emptyLabel,
}: {
  items: InvoiceListRow[];
  emptyLabel: string;
}) {
  const t = useBillingTranslation();
  const { locale } = useLocale();

  if (items.length === 0) {
    return <EmptyState testId="billing.invoices.index.empty" title={emptyLabel} />;
  }

  return (
    <ul className="mt-4 space-y-2" data-testid="billing.invoices.index.list">
      {items.map((invoice) => (
        <li
          key={invoice.id}
          data-testid={`billing.invoices.index.row.${invoice.id}`}
          className="flex flex-wrap items-center justify-between gap-2"
        >
          <span>
            {invoice.number} · {invoice.customerName}
          </span>
          <span>
            {t(`invoices.statuses.${invoice.status}`)} ·{" "}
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
