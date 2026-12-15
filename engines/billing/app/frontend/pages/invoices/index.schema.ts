import { definePage, moneySchema } from "@core/contracts/page_props.schema";
import { hrefSchema } from "@design_system/safe_url";
import { z } from "zod";

export const pageSchema = definePage({
  data: z.object({
    items: z.array(
      z.object({
        id: z.string(),
        number: z.string(),
        customerName: z.string(),
        customerEmail: z.email(),
        status: z.string(),
        total: moneySchema,
        issuedOn: z.string(),
        deleteHref: hrefSchema,
      }),
    ),
    indexHref: hrefSchema,
    newInvoiceHref: hrefSchema,
  }),
  meta: z.object({ formToken: z.string() }),
  query: z.object({}),
  can: ["invoice.create", "invoice.delete"] as const,
});
