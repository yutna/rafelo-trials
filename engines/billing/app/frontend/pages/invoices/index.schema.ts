import { definePage, moneySchema } from "@core/contracts/page_props.schema";
import { hrefSchema } from "@design_system/safe_url";
import { z } from "zod";

const invoiceSchema = z.object({
  id: z.string(),
  number: z.string(),
  customerName: z.string(),
  customerEmail: z.string(),
  status: z.enum(["draft", "issued", "open", "paid", "cancelled", "void"]),
  total: moneySchema,
  issuedOn: z.iso.date(),
  deleteHref: hrefSchema,
});

export const pageSchema = definePage({
  data: z.object({
    items: z.array(invoiceSchema),
    indexHref: hrefSchema,
    newHref: hrefSchema,
  }),
  query: z.object({
    page: z.number().int(),
    perPage: z.number().int(),
    sort: z.string().nullable(),
    direction: z.string(),
    filters: z.record(z.string(), z.string()),
    cursor: z.string().nullable(),
  }),
  meta: z.object({ formToken: z.string() }),
  can: ["invoice.create", "invoice.delete"] as const,
});
