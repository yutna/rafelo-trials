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
        status: z.string(),
        total: moneySchema,
        issuedOn: z.string(),
      }),
    ),
    indexHref: hrefSchema,
    newHref: hrefSchema.nullable(),
  }),
  query: z.object({}),
  can: ["invoice.create"] as const,
});
