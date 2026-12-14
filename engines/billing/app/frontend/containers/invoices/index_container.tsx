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

type Capability = { allowed: boolean; reason: string | null };

type Props = {
  items: InvoiceListRow[];
  indexHref: Href;
  newHref: Href;
  pagination: PaginationData | null;
  can: Record<string, Capability>;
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
  const [ui, setUi] = useUiState({ confirmingId: "" });
  const statusLabels: Record<string, string> = {
    draft: t("invoices.statuses.draft"),
    issued: t("invoices.statuses.issued"),
    open: t("invoices.statuses.open"),
    paid: t("invoices.statuses.paid"),
    cancelled: t("invoices.statuses.cancelled"),
    void: t("invoices.statuses.void"),
  };
  const confirming = items.find((invoice) => invoice.id === ui.confirmingId) ?? null;

  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-display font-semibold" data-testid="billing.invoices.index.title">
          {t("invoices.title")}
        </h1>
        {can["invoice.create"]?.allowed && newHref ? (
          <Link testId="billing.invoices.index.new.link" href={newHref}>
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
      <InvoicesList
        items={items}
        emptyLabel={t("invoices.empty")}
        labels={{
          caption: t("invoices.caption"),
          number: t("invoices.number"),
          customer: t("invoices.customer"),
          status: t("invoices.status"),
          total: t("invoices.total"),
          issuedOn: t("invoices.issued_on"),
          actions: t("invoices.actions"),
          delete: t("invoices.delete"),
        }}
        statusLabels={statusLabels}
        onDeleteRequest={
          can["invoice.delete"]?.allowed ? (id) => setUi({ confirmingId: id }) : undefined
        }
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
      {confirming ? (
        <ConfirmDialog
          testId={`billing.invoices.index.delete.${confirming.id}.dialog`}
          title={t("invoices.delete_title", { number: confirming.number })}
          message={t("invoices.delete_message", { number: confirming.number })}
          confirmLabel={t("invoices.delete_confirm")}
          cancelLabel={t("invoices.delete_cancel")}
          open
          destructive
          onConfirm={() => {
            const href = confirming.deleteHref;
            setUi({ confirmingId: "" });
            router.delete(href, { data: { token: meta.formToken }, preserveScroll: true });
          }}
          onCancel={() => setUi({ confirmingId: "" })}
        />
      ) : null}
    </section>
  );
}
