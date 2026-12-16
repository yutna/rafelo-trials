import { definePage } from "@core/contracts/page_props.schema";
import { hrefSchema } from "@design_system/safe_url";
import { z } from "zod";

export const pageSchema = definePage({
  data: z.object({
    items: z.array(
      z.object({
        id: z.string(),
        label: z.string(),
        showHref: hrefSchema.nullable(),
        editHref: hrefSchema.nullable(),
      }),
    ),
    indexHref: hrefSchema,
    newHref: hrefSchema.nullable(),
  }),
  query: z.object({}),
  can: [] as const,
});
