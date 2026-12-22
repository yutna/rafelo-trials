import type { DataTableColumn } from "@design_system/data_table.types";

import { Badge } from "@design_system/badge";
import { Button } from "@design_system/button";
import { DataTable } from "@design_system/data_table";
import { formatDate, formatMoney } from "@design_system/formatters";
import { useLocale } from "@design_system/i18n_provider";

import type { InvoiceDeleteTarget, InvoiceListRow } from "./list.types";

type Labels = {
  number: string;
  customer: string;
  status: string;
  total: string;
  issuedOn: string;
  actions: string;
  delete: string;
};

function statusTone(status: string): "neutral" | "success" | "warning" {
  if (status === "paid") return "success";
  if (status === "issued") return "warning";
  return "neutral";
}

export function InvoicesList({
  items,
  caption,
  labels,
  emptyLabel,
  canDelete,
  onDeleteRequest,
}: {
  items: InvoiceListRow[];
  caption: string;
  labels: Labels;
  emptyLabel: string;
  canDelete: boolean;
  onDeleteRequest: (invoice: InvoiceDeleteTarget) => void;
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
    {
      accessorKey: "status",
      header: labels.status,
      enableSorting: false,
      cell: ({ row }) => (
        <Badge
          testId={`billing.invoices.index.status.${row.original.id}`}
          tone={statusTone(row.original.status)}
        >
          {row.original.status}
        </Badge>
      ),
    },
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
      header: labels.actions,
      enableSorting: false,
      cell: ({ row }) => (
        <Button
          testId={`billing.invoices.index.delete.${row.original.id}`}
          variant="danger"
          onPress={() =>
            onDeleteRequest({
              id: row.original.id,
              number: row.original.number,
              deleteHref: row.original.deleteHref,
            })
          }
        >
          {labels.delete}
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
