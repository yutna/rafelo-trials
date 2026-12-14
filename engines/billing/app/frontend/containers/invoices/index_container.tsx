import type { InvoiceListRow } from "@billing/components/invoices/list.types";
import type { Href } from "@design_system/safe_url";

import { InvoicesList } from "@billing/components/invoices/list";
import { useBillingTranslation } from "@billing/i18n";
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
};

export function InvoicesIndexContainer({ items, indexHref, newHref, pagination, can }: Props) {
  const t = useBillingTranslation();
  const statusLabels: Record<string, string> = {
    draft: t("invoices.statuses.draft"),
    issued: t("invoices.statuses.issued"),
    open: t("invoices.statuses.open"),
    paid: t("invoices.statuses.paid"),
    cancelled: t("invoices.statuses.cancelled"),
    void: t("invoices.statuses.void"),
  };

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
        }}
        statusLabels={statusLabels}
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
