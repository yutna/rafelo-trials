import type { InvoiceListRow } from "@billing/components/invoices/list.types";
import type { Href } from "@design_system/safe_url";

import { InvoicesList } from "@billing/components/invoices/list";
import { useBillingTranslation } from "@billing/i18n";
import { useUiState } from "@core/lib/use_ui_state";
import { ConfirmDialog } from "@design_system/confirm_dialog";
import { focusFirstError } from "@design_system/focus_first_error";
import { Link } from "@design_system/link";
import { Pagination } from "@design_system/pagination";
import { router, useForm } from "@inertiajs/react";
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
  can: {
    "invoice.create": { allowed: boolean; reason: string | null };
    "invoice.delete": { allowed: boolean; reason: string | null };
  };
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
  const form = useForm<Record<string, string>>({});
  const [state, setState] = useUiState<{ pendingId: string | null; attempt: number }>({
    pendingId: null,
    attempt: 0,
  });
  const formErrors: Record<string, string> = { ...errors, ...form.errors };
  const errorSignature = JSON.stringify(formErrors);
  const pending = state.pendingId
    ? (items.find((item) => item.id === state.pendingId) ?? null)
    : null;

  useEffect(() => {
    if (errorSignature !== "{}") focusFirstError();
  }, [errorSignature, state.attempt]);

  function confirmDelete() {
    if (!pending || form.processing) return;

    const href = pending.deleteHref;
    setState({ pendingId: null, attempt: state.attempt + 1 });
    form.transform(() => ({ token: meta.formToken }));
    form.delete(href, { preserveScroll: true });
  }

  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-display font-semibold" data-testid="billing.invoices.index.title">
          {t("invoices.title")}
        </h1>
        {can["invoice.create"]?.allowed ? (
          <Link testId="billing.invoices.index.new.link" href={newInvoiceHref}>
            <span data-testid="billing.invoices.index.new">{t("invoices.new")}</span>
          </Link>
        ) : null}
      </div>
      {formErrors.base ? (
        <p
          role="alert"
          data-testid="billing.invoices.index.error"
          data-error-summary
          tabIndex={-1}
          className="mt-4 text-danger"
        >
          {formErrors.base}
        </p>
      ) : null}
      <InvoicesList
        items={items}
        emptyLabel={t("invoices.empty")}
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
        canDelete={can["invoice.delete"].allowed}
        onDelete={(invoice) => setState({ pendingId: invoice.id })}
      />
      {pending ? (
        <ConfirmDialog
          testId="billing.invoices.index.delete-dialog"
          title={t("invoices.delete_title", { number: pending.number })}
          message={t("invoices.delete_message")}
          confirmLabel={t("invoices.delete")}
          cancelLabel={t("invoices.cancel")}
          open
          onConfirm={confirmDelete}
          onCancel={() => setState({ pendingId: null })}
          destructive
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
