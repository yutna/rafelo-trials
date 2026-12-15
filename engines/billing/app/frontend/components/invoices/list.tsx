import type { Href } from "@design_system/safe_url";

import { EmptyState } from "@design_system/empty_state";
import { Link } from "@design_system/link";

type Item = {
  id: string;
  label: string;
  showHref: Href | null;
  editHref: Href | null;
};

export function InvoicesList({
  items,
  emptyLabel,
  editLabel,
}: {
  items: Item[];
  emptyLabel: string;
  editLabel: string;
}) {
  if (items.length === 0) {
    return <EmptyState testId="billing.invoices.index.empty" title={emptyLabel} />;
  }
  return (
    <ul className="mt-4 space-y-2" data-testid="billing.invoices.index.list">
      {items.map((item) => (
        <li
          key={item.id}
          data-testid={`billing.invoices.index.row.${item.id}`}
          className="flex items-center gap-3"
        >
          {item.showHref ? (
            <Link testId={`billing.invoices.index.row.${item.id}.show`} href={item.showHref}>
              {item.label}
            </Link>
          ) : (
            item.label
          )}
          {item.editHref ? (
            <Link testId={`billing.invoices.index.row.${item.id}.edit`} href={item.editHref}>
              {editLabel}
            </Link>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
