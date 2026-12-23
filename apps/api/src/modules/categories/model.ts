import { t } from "elysia";

import { CategorySourceSchema, StockSchema } from "../../providers/contract";

export const categoryModels = {
  Categories: t.Array(
    t.Object({
      id: t.String({ examples: ["ai"] }),
      name: t.String({ examples: ["AI"] }),
      stocks: t.Nullable(t.Array(StockSchema), {
        description:
          "Most important first. Null when they could not be loaded: worth asking again after a minute.",
      }),
      source: t.Nullable(CategorySourceSchema, {
        description:
          "Whom to credit, with a link. Null for a list of our own, or when there are no stocks.",
      }),
    })
  ),
};
