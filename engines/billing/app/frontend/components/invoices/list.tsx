import type { DataTableColumn } from "@design_system/data_table.types";

import { useBillingTranslation } from "@billing/i18n";
import {
  Button,
  DataTable,
  EmptyState,
  type Href,
  formatDate,
  formatMoney,
  useLocale,
} from "@design_system/public";

import type { InvoiceDeleteTarget, InvoiceListRow } from "./list.types";

const KNOWN_STATUSES = ["open", "draft", "issued", "paid", "cancelled", "void"];

function statusLabel(t: (key: string) => string, status: string): string {
  if (!KNOWN_STATUSES.includes(status)) return status;

  return t(`invoices.statuses.${status}`);
}

function onSortChange() {
  // Sorting stays on the server (BE-07); this table does not offer it yet.
}

type InvoiceRow = {
  id: string;
  number: string;
  customer: string;
  customerEmail: string;
  status: string;
  total: string;
  issuedOn: string;
  deleteHref: Href;
};

export function InvoicesList({
  items,
  emptyLabel,
  canDelete,
  onDeleteRequest,
}: {
  items: InvoiceListRow[];
  emptyLabel: string;
  canDelete: boolean;
  onDeleteRequest: (invoice: InvoiceDeleteTarget) => void;
}) {
  const { locale } = useLocale();
  const t = useBillingTranslation();

  if (items.length === 0) {
    return <EmptyState testId="billing.invoices.index.empty" title={emptyLabel} />;
  }

  const rows: InvoiceRow[] = items.map((invoice) => ({
    id: invoice.id,
    number: invoice.number,
    customer: invoice.customerName,
    customerEmail: invoice.customerEmail,
    status: statusLabel(t, invoice.status),
    total: formatMoney(invoice.total.minor, invoice.total.currency, invoice.total.exponent, locale),
    issuedOn: formatDate(invoice.issuedOn, locale),
    deleteHref: invoice.deleteHref,
  }));
  const columns: DataTableColumn<InvoiceRow>[] = [
    { accessorKey: "number", header: t("invoices.number"), enableSorting: false },
    {
      accessorKey: "customer",
      header: t("invoices.customer"),
      enableSorting: false,
      cell: ({ row }) => (
        <div>
          <span className="font-medium">{row.original.customer}</span>
          <span
            className="block text-sm text-slate-600"
            data-testid={`billing.invoices.index.list.cell.${row.original.id}.customer-email`}
          >
            {row.original.customerEmail}
          </span>
        </div>
      ),
    },
    { accessorKey: "status", header: t("invoices.status"), enableSorting: false },
    { accessorKey: "total", header: t("invoices.total"), enableSorting: false },
    { accessorKey: "issuedOn", header: t("invoices.issued_on"), enableSorting: false },
  ];

  if (canDelete) {
    columns.push({
      id: "delete",
      header: t("invoices.actions"),
      enableSorting: false,
      cell: ({ row }) => (
        <Button
          testId={`billing.invoices.index.list.row.${row.original.id}.delete`}
          variant="danger"
          onPress={() =>
            onDeleteRequest({
              id: row.original.id,
              number: row.original.number,
              deleteHref: row.original.deleteHref,
            })
          }
        >
          {t("invoices.delete")}
        </Button>
      ),
    });
  }

  return (
    <div className="mt-6 overflow-x-auto">
      <DataTable
        testId="billing.invoices.index.list"
        data={rows}
        columns={columns}
        emptyLabel={emptyLabel}
        sort={null}
        onSortChange={onSortChange}
      />
    </div>
  );
}
