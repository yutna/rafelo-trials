import { router } from "@inertiajs/react";

export function useInvoiceExport() {
  return (href: string, token: string) => router.post(href, { token });
}
