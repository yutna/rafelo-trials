import { definePage, moneySchema } from "@core/contracts/page_props.schema";
import { hrefSchema } from "@design_system/safe_url";
import { z } from "zod";

const invoiceSchema = z.object({
  id: z.string(),
  number: z.string(),
  customerName: z.string(),
  customerEmail: z.string(),
  status: z.enum(["draft", "issued", "paid", "void", "open", "cancelled"]),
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
  meta: z.object({ formToken: z.string() }),
  query: z.object({}),
  can: ["invoice.create", "invoice.delete"] as const,
});
