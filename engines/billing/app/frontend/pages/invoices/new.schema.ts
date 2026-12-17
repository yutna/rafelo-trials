import { definePage } from "@core/contracts/page_props.schema";
import { hrefSchema } from "@design_system/safe_url";
import { z } from "zod";

export const pageSchema = definePage({
  data: z.object({
    createHref: hrefSchema,
    indexHref: hrefSchema,
    currency: z.object({
      code: z.string().length(3),
      exponent: z.int().min(0).max(4),
    }),
  }),
  meta: z.object({ formToken: z.string() }),
  query: z.object({}),
  can: [] as const,
  paginated: false,
});
