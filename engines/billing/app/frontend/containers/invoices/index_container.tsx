import type { InvoiceListRow } from "@billing/components/invoices/list.types";
import type { Href } from "@design_system/safe_url";

import { InvoicesList } from "@billing/components/invoices/list";
import { useDeleteInvoice } from "@billing/hooks/invoices/use_delete_invoice";
import { useBillingTranslation } from "@billing/i18n";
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
  query: {
    page: number;
    perPage: number;
    sort: string | null;
    direction: string;
    filters: Record<string, string>;
  };
  can: Record<string, { allowed: boolean; reason: string | null }>;
  meta: { formToken: string };
  errors: Record<string, string>;
};

export function InvoicesIndexContainer({
  items,
  indexHref,
  newHref,
  pagination,
  query,
  can,
  meta,
  errors,
}: Props) {
  const t = useBillingTranslation();
  const canDelete = can["invoice.delete"]?.allowed ?? false;
  const { target, requestDelete, cancelDelete, confirmDelete } = useDeleteInvoice({ meta, query });
  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-display font-semibold" data-testid="billing.invoices.index.title">
          {t("invoices.title")}
        </h1>
        {can["invoice.create"]?.allowed ? (
          <Link
            testId="billing.invoices.index.new.link"
            href={newHref}
            className="rounded-card bg-primary px-4 py-2 text-white"
          >
            <span data-testid="billing.invoices.index.new">{t("invoices.new")}</span>
          </Link>
        ) : null}
      </div>
      {errors.base ? (
        <p role="alert" className="mt-4 text-danger" data-testid="billing.invoices.index.error">
          {errors.base}
        </p>
      ) : null}
      <InvoicesList
        items={items}
        emptyLabel={t("invoices.empty")}
        labels={{
          number: t("invoices.number"),
          customer: t("invoices.customer"),
          status: t("invoices.status"),
          total: t("invoices.total"),
          issuedOn: t("invoices.issued_on"),
          statuses: {
            draft: t("invoices.statuses.draft"),
            issued: t("invoices.statuses.issued"),
            open: t("invoices.statuses.open"),
            paid: t("invoices.statuses.paid"),
            cancelled: t("invoices.statuses.cancelled"),
            void: t("invoices.statuses.void"),
          },
          actions: t("invoices.actions"),
          delete: t("invoices.delete"),
        }}
        canDelete={canDelete}
        onDelete={(invoice) => requestDelete(invoice)}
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
      {canDelete ? (
        <ConfirmDialog
          testId="billing.invoices.index.delete-dialog"
          title={t("invoices.delete_title")}
          message={t("invoices.delete_message", { number: target.number })}
          confirmLabel={t("invoices.delete")}
          cancelLabel={t("invoices.cancel")}
          open={target.id !== ""}
          onConfirm={confirmDelete}
          onCancel={cancelDelete}
          destructive
        />
      ) : null}
    </section>
  );
}
