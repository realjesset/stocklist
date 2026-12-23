import { t } from "elysia";

import {
  CATEGORIES,
  CategorySourceSchema,
  StockSchema,
} from "../../providers/contract";

const ID = `(${CATEGORIES.map(({ id }) => id).join("|")})`;

/** Comma-separated category ids. */
export const CategoryListSchema = t.String({
  pattern: `^${ID}(,${ID})*$`,
  description: "Comma-separated category ids, from `/api/categories`.",
  examples: ["ai,healthcare"],
});

export const categoryModels = {
  Categories: t.Array(
    t.Object({
      id: t.String({ examples: ["ai"] }),
      name: t.String({ examples: ["AI"] }),
    })
  ),
  Collection: t.Object({
    stocks: t.Array(
      t.Composite([
        StockSchema,
        t.Object({
          categories: t.Array(t.String(), {
            description:
              "Which of the chosen categories it is in, the one that ranks it highest first.",
          }),
        }),
      ])
    ),
    sources: t.Array(
      t.Composite([t.Object({ category: t.String() }), CategorySourceSchema]),
      { description: "Whom to credit for each category, with a link." }
    ),
    unavailable: t.Array(t.String(), {
      description:
        "Chosen categories that could not be loaded. Their stocks are missing.",
    }),
  }),
};
