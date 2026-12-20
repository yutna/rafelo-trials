import type { InvoiceListRow } from "@billing/components/invoices/list.types";
import type { Href } from "@design_system/safe_url";

import { InvoicesList } from "@billing/components/invoices/list";
import { useDeleteInvoice } from "@billing/hooks/invoices/use_delete_invoice";
import { useBillingTranslation } from "@billing/i18n";
import { useUiState } from "@core/lib/use_ui_state";
import { ConfirmDialog } from "@design_system/confirm_dialog";
import { Link } from "@design_system/link";
import { Pagination } from "@design_system/pagination";
import { router } from "@inertiajs/react";

type PaginationData =
  | {
      kind: "offset";
      page: number;
      perPage: number;
      total: number;
      pageCount: number;
    }
  | {
      kind: "cursor";
      perPage: number;
      next: string | null;
      prev: string | null;
    };

type PendingDelete = {
  id: string;
  number: string;
  deleteHref: Href;
};

type Props = {
  items: InvoiceListRow[];
  indexHref: Href;
  newInvoiceHref: Href;
  meta: { formToken: string };
  pagination: PaginationData | null;
  can: Record<string, { allowed: boolean; reason: string | null }>;
  errors?: Record<string, string>;
};

export function InvoicesIndexContainer({
  items,
  indexHref,
  newInvoiceHref,
  meta,
  pagination,
  can,
  errors = {},
}: Props) {
  const t = useBillingTranslation();
  const { deleteInvoice, processing } = useDeleteInvoice();
  const [dialog, setDialog] = useUiState<{ pending: PendingDelete | null }>({
    pending: null,
  });
  const canDelete = can["invoice.delete"]?.allowed ?? false;

  function confirmDelete() {
    if (!dialog.pending) return;

    deleteInvoice(dialog.pending.deleteHref, meta.formToken, () => {
      setDialog({ pending: null });
    });
  }

  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-display font-semibold" data-testid="billing.invoices.index.title">
          {t("invoices.title")}
        </h1>
        {can["invoice.create"]?.allowed ? (
          <Link
            testId="billing.invoices.index.new.link"
            href={newInvoiceHref}
            className="rounded-card bg-primary px-4 py-2 text-white"
          >
            <span data-testid="billing.invoices.index.new">{t("invoices.new")}</span>
          </Link>
        ) : null}
      </div>
      {errors.base ? (
        <p
          role="alert"
          data-testid="billing.invoices.index.base-error"
          className="mt-4 text-danger"
        >
          {errors.base}
        </p>
      ) : null}
      <div className="mt-4">
        <InvoicesList
          items={items}
          caption={t("invoices.title")}
          labels={{
            number: t("invoices.number"),
            customer: t("invoices.customer"),
            status: t("invoices.status"),
            total: t("invoices.total"),
            issuedOn: t("invoices.issued_on"),
            actions: t("invoices.actions"),
          }}
          emptyLabel={t("invoices.empty")}
          canDelete={canDelete}
          deleteLabel={t("invoices.delete")}
          onDelete={(invoice) =>
            setDialog({
              pending: {
                id: invoice.id,
                number: invoice.number,
                deleteHref: invoice.deleteHref,
              },
            })
          }
        />
      </div>
      <ConfirmDialog
        testId="billing.invoices.index.delete.dialog"
        title={t("invoices.delete_title")}
        message={t("invoices.delete_message", {
          number: dialog.pending?.number ?? "",
        })}
        confirmLabel={t("invoices.delete")}
        cancelLabel={t("invoices.cancel")}
        open={dialog.pending !== null}
        destructive
        isPending={processing}
        onConfirm={confirmDelete}
        onCancel={() => {
          if (!processing) setDialog({ pending: null });
        }}
      />
      {pagination?.kind === "offset" && pagination.pageCount > 1 ? (
        <Pagination
          testId="billing.invoices.index.pagination"
          page={pagination.page}
          perPage={pagination.perPage}
          total={pagination.total}
          label={t("invoices.pagination")}
          previousLabel={t("invoices.previous")}
          nextLabel={t("invoices.next")}
          onPageChange={(page) => router.get(indexHref, { page })}
        />
      ) : null}
    </section>
  );
}
