import { Elysia } from "elysia";

import { keepInMemory } from "../../lib/keep-in-memory";
import { tags } from "../../openapi/tags";
import { CATEGORIES, isHandPicked } from "../../providers/contract";
import type {
  CategoryProvider,
  CategorySource,
} from "../../providers/contract";
import { ProviderError } from "../../providers/error";
import type { ListStocks } from "../directory";
import { toStock } from "../directory";
import { providerFailures, withProviderFailures } from "../provider-failures";
import { HAND_PICKED } from "./hand-picked";
import { categoryModels } from "./model";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * How many stocks a category lists. A fund can hold hundreds, and one far down its list says
 * little about the category.
 */
const CATEGORY_SIZE = 12;

interface Members {
  source: CategorySource | null;
  symbols: readonly string[];
}

export const categories = (
  provider: CategoryProvider,
  listStocks: ListStocks
) => {
  /** Kept one by one, so that a category that cannot be loaded does not take the others with it. */
  const readers = CATEGORIES.map(({ id, name }) => {
    const read: () => Members | Promise<Members> = isHandPicked(id)
      ? () => ({ source: null, symbols: HAND_PICKED[id] })
      : keepInMemory(async () => await provider.getMembers(id), {
          freshMs: DAY_MS,
          holdFirstFailure: true,
          name: `the category "${name}"`,
        });
    return { id, name, read };
  });

  return new Elysia({ name: "categories", tags: [tags.categories.name] })
    .use(providerFailures)
    .model(categoryModels)
    .get(
      "/categories",
      async () => {
        const [stocks, lists] = await Promise.all([
          listStocks(),
          Promise.all(
            readers.map(async ({ id, name, read }) => {
              try {
                return { id, name, ...(await read()) };
              } catch (error) {
                if (!(error instanceof ProviderError)) {
                  throw error;
                }
                return { id, name, source: null, symbols: null };
              }
            })
          ),
        ]);
        const listed = new Map(stocks.map((stock) => [stock.symbol, stock]));
        return lists.map(({ id, name, source, symbols }) => ({
          id,
          name,
          source,
          // Symbols that are not listed here, such as those from abroad, take no place.
          stocks:
            symbols
              ?.flatMap((symbol) => listed.get(symbol) ?? [])
              .slice(0, CATEGORY_SIZE)
              .map(toStock) ?? null,
        }));
      },
      {
        response: withProviderFailures("Categories"),
        detail: {
          operationId: "listCategories",
          summary: "Categories with their stocks",
          description:
            "In the order to show them, each with at most twelve stocks. A stock can be in several.",
        },
      }
    );
};
