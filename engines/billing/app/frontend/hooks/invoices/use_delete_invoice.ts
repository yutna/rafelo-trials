import type { Href } from "@design_system/safe_url";

import { useUiState } from "@core/lib/use_ui_state";
import { router } from "@inertiajs/react";
import { useRef } from "react";

export function useDeleteInvoice() {
  const [state, setState] = useUiState({ processing: false });
  const pending = useRef(false);

  function deleteInvoice(href: Href, token: string, onFinished?: () => void) {
    if (pending.current || state.processing) return;

    pending.current = true;
    setState({ processing: true });
    router.delete(href, {
      data: { token },
      preserveScroll: true,
      preserveState: true,
      onFinish: () => {
        pending.current = false;
        setState({ processing: false });
        onFinished?.();
      },
    });
  }

  return { deleteInvoice, processing: state.processing };
}
