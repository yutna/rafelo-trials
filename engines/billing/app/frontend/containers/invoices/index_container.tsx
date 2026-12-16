import type { InvoiceListRow, InvoiceStatus } from "@billing/components/invoices/list.types";
import type { Href } from "@design_system/safe_url";

import { InvoicesList } from "@billing/components/invoices/list";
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

type Props = {
  items: InvoiceListRow[];
  indexHref: Href;
  newHref: Href | null;
  pagination: PaginationData | null;
  can: Record<string, { allowed: boolean; reason: string | null }>;
  meta: { formToken: string };
};

export function InvoicesIndexContainer({
  items,
  indexHref,
  newHref,
  pagination,
  can,
  meta,
}: Props) {
  const t = useBillingTranslation();
  const [deleteDialog, setDeleteDialog] = useUiState({
    targetId: null as string | null,
    pendingId: null as string | null,
  });
  const canDelete = can["invoice.delete"]?.allowed ?? false;
  const target = deleteDialog.targetId
    ? items.find((item) => item.id === deleteDialog.targetId)
    : undefined;
  const targetDeleteHref = target?.deleteHref ?? null;
  const listItems = items.map((item) => ({
    ...item,
    deleteHref: canDelete ? item.deleteHref : null,
  }));
  const statusLabels: Record<InvoiceStatus, string> = {
    draft: t("invoices.statuses.draft"),
    issued: t("invoices.statuses.issued"),
    paid: t("invoices.statuses.paid"),
    void: t("invoices.statuses.void"),
  };
  const columns = {
    number: t("invoices.number"),
    customer: t("invoices.customer"),
    status: t("invoices.status"),
    total: t("invoices.total"),
    issuedOn: t("invoices.issued_on"),
    actions: t("invoices.actions"),
  };

  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-display font-semibold" data-testid="billing.invoices.index.title">
          {t("invoices.title")}
        </h1>
        {can["invoice.create"]?.allowed && newHref ? (
          <Link
            testId="billing.invoices.index.new.link"
            href={newHref}
            className="rounded-card bg-primary px-4 py-2 text-white"
          >
            <span data-testid="billing.invoices.index.new">{t("invoices.new")}</span>
          </Link>
        ) : null}
      </div>
      <InvoicesList
        items={listItems}
        emptyLabel={t("invoices.empty")}
        columns={columns}
        statusLabels={statusLabels}
        deleteLabel={t("invoices.delete")}
        pendingId={deleteDialog.pendingId}
        onDelete={(id) => setDeleteDialog({ targetId: id })}
      />
      {target && targetDeleteHref ? (
        <ConfirmDialog
          testId="billing.invoices.index.confirm"
          title={t("invoices.confirm_delete_title")}
          message={t("invoices.confirm_delete_message")}
          confirmLabel={t("invoices.delete")}
          cancelLabel={t("invoices.cancel")}
          open
          destructive
          onCancel={() => setDeleteDialog({ targetId: null })}
          onConfirm={() => {
            setDeleteDialog({ targetId: null, pendingId: target.id });
            router.delete(targetDeleteHref, {
              data: { token: meta.formToken },
              preserveScroll: true,
              onFinish: () => setDeleteDialog({ pendingId: null }),
            });
          }}
        />
      ) : null}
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
