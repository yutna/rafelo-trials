import type { InvoiceListRow, InvoiceStatus } from "@billing/components/invoices/list.types";
import type { Href } from "@design_system/safe_url";

import { InvoicesList } from "@billing/components/invoices/list";
import { useBillingTranslation } from "@billing/i18n";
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
  pagination: PaginationData | null;
  can: Record<string, { allowed: boolean; reason: string | null }>;
};

export function InvoicesIndexContainer({ items, indexHref, pagination }: Props) {
  const t = useBillingTranslation();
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
  };

  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <h1 className="text-display font-semibold" data-testid="billing.invoices.index.title">
        {t("invoices.title")}
      </h1>
      <InvoicesList
        items={items}
        emptyLabel={t("invoices.empty")}
        columns={columns}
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
