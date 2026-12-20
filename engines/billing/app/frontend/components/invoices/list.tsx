import type { DataTableColumn } from "@design_system/data_table.types";

import { Button } from "@design_system/button";
import { DataTable } from "@design_system/data_table";
import { formatDate, formatMoney } from "@design_system/formatters";
import { useLocale } from "@design_system/i18n_provider";

import type { InvoiceListRow } from "./list.types";

type Labels = {
  number: string;
  customer: string;
  status: string;
  total: string;
  issuedOn: string;
  actions?: string;
};

export function InvoicesList({
  items,
  caption,
  labels,
  emptyLabel,
  canDelete = false,
  deleteLabel = "",
  onDelete,
}: {
  items: InvoiceListRow[];
  caption: string;
  labels: Labels;
  emptyLabel: string;
  canDelete?: boolean;
  deleteLabel?: string;
  onDelete?: (invoice: InvoiceListRow) => void;
}) {
  const { locale, timeZone } = useLocale();
  const columns: DataTableColumn<InvoiceListRow>[] = [
    { accessorKey: "number", header: labels.number, enableSorting: false },
    {
      accessorKey: "customerName",
      header: labels.customer,
      enableSorting: false,
      cell: ({ row }) => (
        <>
          <span className="block">{row.original.customerName}</span>
          <span
            className="block text-muted-foreground"
            data-testid={`billing.invoices.index.row.${row.original.id}.customer_email`}
          >
            {row.original.customerEmail}
          </span>
        </>
      ),
    },
    { accessorKey: "status", header: labels.status, enableSorting: false },
    {
      id: "total",
      header: labels.total,
      enableSorting: false,
      accessorFn: (item) => item.total,
      cell: ({ row }) =>
        formatMoney(
          row.original.total.minor,
          row.original.total.currency,
          row.original.total.exponent,
          locale,
        ),
    },
    {
      accessorKey: "issuedOn",
      header: labels.issuedOn,
      enableSorting: false,
      cell: ({ row }) => formatDate(row.original.issuedOn, locale, timeZone),
    },
  ];

  if (canDelete) {
    columns.push({
      id: "actions",
      header: labels.actions ?? "",
      enableSorting: false,
      cell: ({ row }) => (
        <Button
          testId={`billing.invoices.index.row.${row.original.id}.delete`}
          variant="ghost"
          className="text-danger"
          onPress={() => onDelete?.(row.original)}
        >
          {deleteLabel}
        </Button>
      ),
    });
  }

  return (
    <DataTable
      testId="billing.invoices.index.table"
      caption={caption}
      data={items}
      columns={columns}
      emptyLabel={emptyLabel}
      sort={null}
      onSortChange={() => undefined}
    />
  );
}
