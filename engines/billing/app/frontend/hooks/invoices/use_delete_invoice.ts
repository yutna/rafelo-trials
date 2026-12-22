import type { Href } from "@design_system/safe_url";

import { useForm } from "@inertiajs/react";

export function useDeleteInvoice(meta: { formToken: string }) {
  const form = useForm<{ token: string }>({ token: meta.formToken });

  function remove(href: Href, onFinished?: () => void) {
    if (form.processing) return;

    // Read the token from the current props at submit time (BE-15).
    form.transform(() => ({ token: meta.formToken }));
    form.delete(href, {
      preserveScroll: true,
      onFinish: () => onFinished?.(),
    });
  }

  return { remove, processing: form.processing };
}
