import type { InvoiceListRow } from "@billing/components/invoices/list.types";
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
  newHref: Href;
  pagination: PaginationData | null;
  can: Record<string, { allowed: boolean; reason: string | null }>;
  meta: { formToken: string };
  errors: Record<string, string>;
};

export function InvoicesIndexContainer({
  items,
  indexHref,
  newHref,
  pagination,
  can,
  meta,
  errors,
}: Props) {
  const t = useBillingTranslation();
  const [deleteState, setDeleteState] = useUiState<{ invoiceId: string | null }>({
    invoiceId: null,
  });
  const canDelete = can["invoice.delete"]?.allowed === true;
  const pendingDelete =
    canDelete && deleteState.invoiceId
      ? (items.find((invoice) => invoice.id === deleteState.invoiceId) ?? null)
      : null;

  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-display font-semibold" data-testid="billing.invoices.index.title">
          {t("invoices.title")}
        </h1>
        {can["invoice.create"]?.allowed ? (
          <Link testId="billing.invoices.index.new.link" href={newHref}>
            <span data-testid="billing.invoices.index.new">{t("invoices.new")}</span>
          </Link>
        ) : null}
      </div>
      {errors.base ? (
        <p
          role="alert"
          data-testid="billing.invoices.index.base-error"
          data-error-summary
          tabIndex={-1}
          className="mt-4 text-danger"
        >
          {errors.base}
        </p>
      ) : null}
      <InvoicesList
        items={items}
        emptyLabel={t("invoices.empty")}
        canDelete={canDelete}
        onDelete={(invoice) => setDeleteState({ invoiceId: invoice.id })}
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
      <ConfirmDialog
        testId="billing.invoices.index.confirm"
        title={t("invoices.confirm_title", { number: pendingDelete?.number ?? "" })}
        message={t("invoices.confirm_message")}
        confirmLabel={t("invoices.delete")}
        cancelLabel={t("invoices.cancel")}
        open={pendingDelete !== null}
        destructive
        onConfirm={() => {
          if (!pendingDelete) return;
          const deleteHref = pendingDelete.deleteHref;
          setDeleteState({ invoiceId: null });
          router.delete(deleteHref, {
            data: { token: meta.formToken },
            preserveScroll: true,
          });
        }}
        onCancel={() => setDeleteState({ invoiceId: null })}
      />
    </section>
  );
}
