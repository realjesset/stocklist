import type { CategoryId, Stock } from "../../providers/contract";

/**
 * How many of a category's stocks count as being in it. A fund can hold hundreds, and one far
 * down says little: Roblox is in a technology fund, but nobody would call it a tech giant.
 */
const CATEGORY_SIZE = 30;

interface CategoryList {
  id: CategoryId;
  /** Most important first, each once. */
  symbols: readonly string[];
}

interface Found {
  categories: CategoryId[];
  /** The best place it has in any of the categories, from 0. */
  place: number;
  stock: Stock;
}

/**
 * Merges categories into one list of stocks, ordered by the best place a stock has in any of
 * them: the first of every category, then the second of every category, and so on, so that
 * none is crowded out by others that overlap. Among stocks with the same best place, those in
 * more of the categories come first. The limit cuts this order and never changes it.
 *
 * Symbols missing from `stocks`, such as those listed abroad, take no place. Each category
 * gives its first `CATEGORY_SIZE` stocks and no more.
 */
export const buildCollection = (
  categories: readonly CategoryList[],
  stocks: readonly Stock[],
  limit: number
) => {
  const wanted = new Set(categories.flatMap(({ symbols }) => symbols));
  const known = new Map(
    stocks
      .filter(({ symbol }) => wanted.has(symbol))
      .map((stock) => [stock.symbol, stock])
  );

  const found = new Map<string, Found>();
  for (const { id, symbols } of categories) {
    const listed = symbols
      .flatMap((symbol) => known.get(symbol) ?? [])
      .slice(0, CATEGORY_SIZE);
    for (const [place, stock] of listed.entries()) {
      const earlier = found.get(stock.symbol);
      if (earlier) {
        earlier.categories.push(id);
        earlier.place = Math.min(earlier.place, place);
      } else {
        found.set(stock.symbol, { categories: [id], place, stock });
      }
    }
  }

  return [...found.values()]
    .toSorted(
      (a, b) => a.place - b.place || b.categories.length - a.categories.length
    )
    .slice(0, limit)
    .map(({ categories: ids, stock }) => ({ ...stock, categories: ids }));
};
