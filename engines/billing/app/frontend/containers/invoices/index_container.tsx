import type { InvoiceDeleteTarget, InvoiceListRow } from "@billing/components/invoices/list.types";
import type { Href } from "@design_system/public";

import { InvoicesList } from "@billing/components/invoices/list";
import { useDeleteInvoice } from "@billing/hooks/invoices/use_delete_invoice";
import { useBillingTranslation } from "@billing/i18n";
import { useUiState } from "@core/lib/use_ui_state";
import { ConfirmDialog, Link } from "@design_system/public";

type Props = {
  items: InvoiceListRow[];
  newHref: Href;
  previousHref: Href | null;
  nextHref: Href | null;
  meta: { formToken: string };
  errors: Record<string, string>;
  can: Record<string, { allowed: boolean; reason: string | null }>;
};

export function InvoicesIndexContainer({
  items,
  newHref,
  previousHref,
  nextHref,
  meta,
  errors,
  can,
}: Props) {
  const t = useBillingTranslation();
  const canDelete = can["invoice.delete"]?.allowed === true;
  const [dialog, setDialog] = useUiState<{ invoice: InvoiceDeleteTarget | null }>({
    invoice: null,
  });
  const { remove } = useDeleteInvoice(meta);

  function confirmDelete() {
    const invoice = dialog.invoice;
    setDialog({ invoice: null });
    if (invoice) remove(invoice.deleteHref);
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
            <span data-testid="billing.invoices.index.new">{t("invoices.add")}</span>
          </Link>
        ) : null}
      </div>
      {errors.base ? (
        <p role="alert" data-testid="billing.invoices.index.error" className="mt-4 text-danger">
          {errors.base}
        </p>
      ) : null}
      <InvoicesList
        items={items}
        emptyLabel={t("invoices.empty")}
        canDelete={canDelete}
        onDeleteRequest={(invoice) => setDialog({ invoice })}
      />
      <nav aria-label={t("invoices.pagination")} className="mt-6 flex gap-4">
        {previousHref ? (
          <Link testId="billing.invoices.index.previous.link" href={previousHref}>
            {t("invoices.previous")}
          </Link>
        ) : null}
        {nextHref ? (
          <Link testId="billing.invoices.index.next.link" href={nextHref}>
            {t("invoices.next")}
          </Link>
        ) : null}
      </nav>
      {dialog.invoice ? (
        <ConfirmDialog
          testId="billing.invoices.index.delete"
          title={t("invoices.delete_title")}
          message={t("invoices.delete_message", { number: dialog.invoice.number })}
          confirmLabel={t("invoices.delete")}
          cancelLabel={t("invoices.cancel")}
          open
          onConfirm={confirmDelete}
          onCancel={() => setDialog({ invoice: null })}
          destructive
        />
      ) : null}
    </section>
  );
}
