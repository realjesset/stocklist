import { Elysia, t } from "elysia";

import { keepInMemory } from "../../lib/keep-in-memory";
import { tags } from "../../openapi/tags";
import { CATEGORIES } from "../../providers/contract";
import type { CategoryProvider } from "../../providers/contract";
import { ProviderError } from "../../providers/error";
import type { ListStocks } from "../directory";
import { providerFailures, withProviderFailures } from "../provider-failures";
import { buildCollection } from "./collection";
import { categoryModels, CategoryListSchema } from "./model";

const DAY_MS = 24 * 60 * 60 * 1000;

export const categories = (
  provider: CategoryProvider,
  listStocks: ListStocks
) => {
  // One each, so that a category that cannot be loaded does not take the others with it.
  const kept = CATEGORIES.map(({ id, name }) => {
    const read = keepInMemory(async () => await provider.getMembers(id), {
      freshMs: DAY_MS,
      holdFirstFailure: true,
      name: `the category "${name}"`,
    });
    return {
      id,
      load: async () => {
        try {
          return { id, members: await read() };
        } catch (error) {
          if (!(error instanceof ProviderError)) {
            throw error;
          }
          console.error(`Could not load the category "${name}"`, error);
          return { id, error };
        }
      },
    };
  });

  return new Elysia({ name: "categories", tags: [tags.categories.name] })
    .model(categoryModels)
    .get("/categories", () => [...CATEGORIES], {
      response: { 200: "Categories" },
      detail: {
        operationId: "listCategories",
        summary: "Categories to choose from",
        description: "In the order to show them.",
      },
    })
    .use(providerFailures)
    .get(
      "/collections",
      async ({ query }) => {
        const chosen = new Set<string>(query.categories.split(","));
        const [stocks, ...results] = await Promise.all([
          listStocks(),
          ...kept
            .filter(({ id }) => chosen.has(id))
            .map(async ({ load }) => await load()),
        ]);
        const loaded = results.flatMap(({ id, members }) =>
          members ? [{ id, ...members }] : []
        );
        const failed = results.flatMap(({ id, error }) =>
          error ? [{ id, error }] : []
        );
        if (loaded.length === 0 && failed[0]) {
          throw failed[0].error;
        }
        return {
          stocks: buildCollection(loaded, stocks, query.limit ?? 20),
          sources: loaded.map(({ id, source }) => ({
            category: id,
            ...source,
          })),
          unavailable: failed.map(({ id }) => id),
        };
      },
      {
        query: t.Object({
          categories: CategoryListSchema,
          limit: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
        }),
        response: withProviderFailures("Collection"),
        detail: {
          operationId: "getCollection",
          summary: "Stocks from chosen categories",
          description:
            "One list for all the categories, without duplicates: the first stock of each, then the second of each, and so on. Among those, stocks in more of the categories come first. A smaller `limit` returns the start of the same list. The live price stream may carry fewer stocks than the largest `limit`, and reports the rest as `notLive`.",
        },
      }
    );
};
