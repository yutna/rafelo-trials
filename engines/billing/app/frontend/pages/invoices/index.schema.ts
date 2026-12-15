import { definePage, moneySchema } from "@core/contracts/page_props.schema";
import { hrefSchema } from "@design_system/safe_url";
import { z } from "zod";

const invoiceSchema = z.object({
  id: z.string(),
  number: z.string(),
  status: z.enum(["draft", "issued", "paid", "void"]),
  total: moneySchema,
  issuedOn: z.string(),
});

const exportSchema = z.object({
  id: z.string(),
  filename: z.string(),
  href: hrefSchema,
});

export const pageSchema = definePage({
  data: z.object({
    items: z.array(invoiceSchema),
    indexHref: hrefSchema,
    exportHref: hrefSchema,
    exports: z.array(exportSchema),
    filterHrefs: z.array(
      z.object({ key: z.string(), label: z.string(), href: hrefSchema, current: z.boolean() }),
    ),
  }),
  meta: z.object({ formToken: z.string() }),
  query: z.object({
    page: z.int(),
    perPage: z.int(),
    sort: z.string().nullable(),
    direction: z.string(),
    filters: z.record(z.string(), z.string()),
    cursor: z.string().nullable(),
  }),
  can: ["invoice.export"] as const,
});
