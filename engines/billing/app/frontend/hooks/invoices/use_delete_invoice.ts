import type { Href } from "@design_system/public";

import { useForm } from "@inertiajs/react";

export function useDeleteInvoice(meta: { formToken: string }) {
  const form = useForm<{ token: string }>({ token: meta.formToken });

  function remove(href: Href) {
    if (form.processing) return;

    // Read the token from the current props at submit time (BE-15).
    form.transform(() => ({ token: meta.formToken }));
    form.delete(href, { preserveScroll: true });
  }

  return { remove, processing: form.processing };
}
