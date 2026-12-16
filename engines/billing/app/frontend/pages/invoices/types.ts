import type { Href } from "@design_system/safe_url";

export type InvoiceItem = {
  id: string;
  label: string;
  showHref: Href | null;
  editHref: Href | null;
};
