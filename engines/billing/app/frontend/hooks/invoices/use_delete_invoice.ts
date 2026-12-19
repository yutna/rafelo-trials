import type { Href } from "@design_system/safe_url";

import { useUiState } from "@core/lib/use_ui_state";
import { router } from "@inertiajs/react";

export function useDeleteInvoice() {
  const [state, setState] = useUiState({ processing: false });

  function deleteInvoice(href: Href, token: string, onFinished?: () => void) {
    if (state.processing) return;

    setState({ processing: true });
    router.delete(href, {
      data: { token },
      preserveScroll: true,
      onFinish: () => {
        setState({ processing: false });
        onFinished?.();
      },
    });
  }

  return { deleteInvoice, processing: state.processing };
}
