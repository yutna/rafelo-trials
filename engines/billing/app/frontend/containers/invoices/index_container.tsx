import type { InvoiceRow } from "@billing/components/invoices/list.types";
import type { Href } from "@design_system/safe_url";

import { InvoicesList } from "@billing/components/invoices/list";
import { useInvoiceExport } from "@billing/hooks/invoices/use_invoice_export";
import { useBillingTranslation } from "@billing/i18n";
import { Button } from "@design_system/button";
import { DownloadLink } from "@design_system/download_link";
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
  items: InvoiceRow[];
  indexHref: Href;
  exportHref: Href;
  exports: { id: string; filename: string; href: Href }[];
  filterHrefs: { key: string; label: string; href: Href; current: boolean }[];
  pagination: PaginationData | null;
  can: Record<string, { allowed: boolean; reason: string | null }>;
  meta: { formToken: string };
};

export function InvoicesIndexContainer({
  items,
  indexHref,
  exportHref,
  exports,
  filterHrefs,
  pagination,
  can,
  meta,
}: Props) {
  const t = useBillingTranslation();
  const exportInvoices = useInvoiceExport();
  const statusLabels = {
    draft: t("invoices.statuses.draft"),
    issued: t("invoices.statuses.issued"),
    paid: t("invoices.statuses.paid"),
    void: t("invoices.statuses.void"),
  };
  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-display font-semibold" data-testid="billing.invoices.index.title">
            {t("invoices.title")}
          </h1>
          <p className="mt-1 text-slate-600">{t("invoices.subtitle")}</p>
        </div>
        {can["invoice.export"]?.allowed ? (
          <Button
            testId="billing.invoices.index.export"
            variant="secondary"
            onPress={() => exportInvoices(exportHref, meta.formToken)}
          >
            {t("invoices.export")}
          </Button>
        ) : null}
      </div>

      {exports.length > 0 ? (
        <section className="mt-6" aria-label={t("invoices.exports")}>
          <h2 className="font-semibold" data-testid="billing.invoices.index.exports.title">
            {t("invoices.exports")}
          </h2>
          <ul className="mt-2 space-y-1">
            {exports.map((item) => (
              <li key={item.id}>
                <DownloadLink
                  testId={`billing.invoices.index.download.${item.id}`}
                  href={item.href}
                >
                  {t("invoices.download", { filename: item.filename })}
                </DownloadLink>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <nav aria-label={t("invoices.filter")} className="mt-6 flex flex-wrap gap-2">
        {filterHrefs.map((filter) => (
          <Link
            key={filter.key}
            testId={`billing.invoices.index.filter.${filter.key}.link`}
            href={filter.href}
            className={filter.current ? "font-semibold underline" : "underline"}
          >
            <span data-testid={`billing.invoices.index.filter.${filter.key}`}>{filter.label}</span>
          </Link>
        ))}
      </nav>

      <InvoicesList items={items} emptyLabel={t("invoices.empty")} statusLabels={statusLabels} />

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
