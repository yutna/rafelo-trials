import { router } from "@inertiajs/react";

export function useInvoiceDelete() {
  return (href: string, token: string) => {
    router.delete(href, { data: { token }, preserveScroll: true });
  };
}
