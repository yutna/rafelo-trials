import type { Href } from "@design_system/safe_url";

import { useUiState } from "@core/lib/use_ui_state";
import { router } from "@inertiajs/react";

type DeleteQuery = {
  page: number;
  perPage: number;
  sort: string | null;
  direction: string;
  filters: Record<string, string>;
};

type DeleteTarget = {
  id: string;
  number: string;
  deleteHref: Href;
};

const noTarget: DeleteTarget = { id: "", number: "", deleteHref: "" };

export function useDeleteInvoice({
  meta,
  query,
}: {
  meta: { formToken: string };
  query: DeleteQuery;
}) {
  const [target, setTarget] = useUiState<DeleteTarget>(noTarget);

  function requestDelete(invoice: DeleteTarget) {
    setTarget({ id: invoice.id, number: invoice.number, deleteHref: invoice.deleteHref });
  }

  function cancelDelete() {
    setTarget(noTarget);
  }

  function confirmDelete() {
    if (target.id === "") return;
    const { deleteHref } = target;
    setTarget(noTarget);
    router.delete(deleteHref, {
      data: {
        token: meta.formToken,
        page: query.page,
        perPage: query.perPage,
        sort: query.sort ?? undefined,
        direction: query.direction,
        ...query.filters,
      },
      preserveScroll: true,
    });
  }

  return { target, requestDelete, cancelDelete, confirmDelete };
}
