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
  items: {
    id: string;
    number: string;
    customerName: string;
    customerEmail: string;
    status: string;
    total: { minor: number; currency: string; exponent: number };
    issuedOn: string;
    deleteHref: Href;
  }[];
  indexHref: Href;
  newHref: Href;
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
  const [deleteState, setDeleteState] = useUiState({ pendingId: "", deleting: false });
  const canDelete = can["invoice.delete"]?.allowed ?? false;
  const pending = items.find((invoice) => invoice.id === deleteState.pendingId) ?? null;

  function confirmDelete() {
    if (!pending || deleteState.deleting) return;
    setDeleteState({ deleting: true });
    router.delete(pending.deleteHref, {
      data: { token: meta.formToken },
      preserveScroll: true,
      onFinish: () => setDeleteState({ pendingId: "", deleting: false }),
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
            href={newHref}
            className="rounded-card bg-primary px-4 py-2 text-white"
          >
            <span data-testid="billing.invoices.index.new">{t("invoices.new")}</span>
          </Link>
        ) : null}
      </div>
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
            delete: t("invoices.delete"),
          }}
          emptyLabel={t("invoices.empty")}
          canDelete={canDelete}
          onDeleteRequest={(invoice) => setDeleteState({ pendingId: invoice.id, deleting: false })}
        />
      </div>
      <ConfirmDialog
        testId="billing.invoices.index.delete.dialog"
        title={t("invoices.delete_confirm_title")}
        message={t("invoices.delete_confirm_message", { number: pending?.number ?? "" })}
        confirmLabel={t("invoices.delete")}
        cancelLabel={t("invoices.cancel")}
        open={pending !== null}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteState({ pendingId: "", deleting: false })}
        destructive
        isPending={deleteState.deleting}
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
