import { useBillingTranslation } from "@billing/i18n";
import { EmptyState } from "@design_system/empty_state";
import { formatDate, formatMoney } from "@design_system/formatters";
import { useLocale } from "@design_system/i18n_provider";

import type { InvoiceRow } from "./list.types";

export function InvoicesList({ items, emptyLabel }: { items: InvoiceRow[]; emptyLabel: string }) {
  const { locale, timeZone } = useLocale();
  const t = useBillingTranslation();

  if (items.length === 0) {
    return <EmptyState testId="billing.invoices.index.empty" title={emptyLabel} />;
  }

  return (
    <table
      className="mt-4 w-full border-collapse text-left text-sm"
      data-testid="billing.invoices.index.list"
    >
      <caption className="sr-only">{t("invoices.title")}</caption>
      <thead>
        <tr className="border-b border-slate-200">
          <th scope="col" className="py-2 font-medium">
            {t("invoices.number")}
          </th>
          <th scope="col" className="py-2 font-medium">
            {t("invoices.customer")}
          </th>
          <th scope="col" className="py-2 font-medium">
            {t("invoices.status")}
          </th>
          <th scope="col" className="py-2 text-right font-medium">
            {t("invoices.total")}
          </th>
          <th scope="col" className="py-2 font-medium">
            {t("invoices.issued_on")}
          </th>
        </tr>
      </thead>
      <tbody>
        {items.map((invoice) => (
          <tr
            key={invoice.id}
            data-testid={`billing.invoices.index.row.${invoice.id}`}
            className="border-b border-slate-100"
          >
            <th
              scope="row"
              data-testid={`billing.invoices.index.row.${invoice.id}.number`}
              className="py-2 font-medium"
            >
              {invoice.number}
            </th>
            <td data-testid={`billing.invoices.index.row.${invoice.id}.customer`}>
              <div>{invoice.customerName}</div>
              <div
                data-testid={`billing.invoices.index.row.${invoice.id}.customer-email`}
                className="text-muted-foreground"
              >
                {invoice.customerEmail}
              </div>
            </td>
            <td data-testid={`billing.invoices.index.row.${invoice.id}.status`}>
              {invoice.status}
            </td>
            <td
              data-testid={`billing.invoices.index.row.${invoice.id}.total`}
              className="text-right"
            >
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
          </tr>
        ))}
      </tbody>
    </table>
  );
}
