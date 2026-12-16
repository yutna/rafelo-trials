import { EmptyState } from "@design_system/empty_state";
import { formatDate, formatMoney } from "@design_system/formatters";
import { useLocale } from "@design_system/i18n_provider";

import type { InvoiceListLabels, InvoiceListRow } from "./list.types";

export function InvoicesList({
  items,
  emptyLabel,
  labels,
}: {
  items: InvoiceListRow[];
  emptyLabel: string;
  labels: InvoiceListLabels;
}) {
  const { locale } = useLocale();

  if (items.length === 0) {
    return <EmptyState testId="billing.invoices.index.empty" title={emptyLabel} />;
  }

  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full text-left" data-testid="billing.invoices.index.list">
        <thead>
          <tr className="border-b border-slate-200">
            <th scope="col" className="py-2 pr-4 font-medium">
              {labels.number}
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              {labels.customerName}
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              {labels.status}
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              {labels.total}
            </th>
            <th scope="col" className="py-2 font-medium">
              {labels.issuedOn}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {items.map((item) => (
            <tr key={item.id} data-testid={`billing.invoices.index.row.${item.id}`}>
              <td className="py-2 pr-4">{item.number}</td>
              <td className="py-2 pr-4">{item.customerName}</td>
              <td className="py-2 pr-4">{item.status}</td>
              <td className="py-2 pr-4">
                {formatMoney(item.total.minor, item.total.currency, item.total.exponent, locale)}
              </td>
              <td className="py-2">{formatDate(item.issuedOn, locale)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
