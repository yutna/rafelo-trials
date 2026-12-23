import type { InvoiceListRow } from "@billing/components/invoices/list.types";
import type { Href } from "@design_system/safe_url";

import { InvoicesList } from "@billing/components/invoices/list";
import { useBillingTranslation } from "@billing/i18n";
import { useUiState } from "@core/lib/use_ui_state";
import { ConfirmDialog } from "@design_system/confirm_dialog";
import { focusFirstError } from "@design_system/focus_first_error";
import { Link } from "@design_system/link";
import { Pagination } from "@design_system/pagination";
import { router } from "@inertiajs/react";
import { useEffect } from "react";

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
  newInvoiceHref: Href;
  pagination: PaginationData | null;
  can: Record<string, { allowed: boolean; reason: string | null }>;
  meta: { formToken: string };
  errors: Record<string, string>;
};

export function InvoicesIndexContainer({
  items,
  indexHref,
  newInvoiceHref,
  pagination,
  can,
  meta,
  errors,
}: Props) {
  const t = useBillingTranslation();
  const [state, setState] = useUiState<{ pendingId: string | null; processing: boolean }>({
    pendingId: null,
    processing: false,
  });
  const canDelete = can["invoice.delete"]?.allowed ?? false;
  const pendingInvoice = state.pendingId
    ? (items.find((invoice) => invoice.id === state.pendingId) ?? null)
    : null;

  useEffect(() => {
    if (errors.base) focusFirstError();
  }, [errors.base]);

  function closeConfirm() {
    if (!state.processing) setState({ pendingId: null });
  }

  function confirmDelete() {
    if (!pendingInvoice || state.processing) return;
    const href = pendingInvoice.deleteHref;
    setState({ processing: true });
    router.delete(href, {
      data: { token: meta.formToken },
      preserveScroll: true,
      onSuccess: () => setState({ pendingId: null, processing: false }),
      onError: () => setState({ pendingId: null, processing: false }),
      onFinish: () => setState({ processing: false }),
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
        labels={{
          number: t("invoices.number"),
          customer: t("invoices.customer"),
          status: t("invoices.status"),
          total: t("invoices.total"),
          issuedOn: t("invoices.issued_on"),
          actions: t("invoices.actions"),
          delete: t("invoices.delete"),
        }}
        canDelete={canDelete}
        onDelete={(invoice) => setState({ pendingId: invoice.id })}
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
          onPageChange={(page) => router.get(indexHref, { page, per_page: pagination.perPage })}
        />
      ) : null}
      <ConfirmDialog
        testId="billing.invoices.index.delete_confirm"
        title={t("invoices.delete_title", { number: pendingInvoice?.number ?? "" })}
        message={t("invoices.delete_message")}
        confirmLabel={t("invoices.delete")}
        cancelLabel={t("invoices.cancel")}
        open={pendingInvoice !== null}
        onConfirm={confirmDelete}
        onCancel={closeConfirm}
        destructive
        isPending={state.processing}
      />
    </section>
  );
}
