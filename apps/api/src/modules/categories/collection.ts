import type { CategoryId, Stock } from "../../providers/contract";

interface CategoryList {
  id: CategoryId;
  /** Most important first. */
  symbols: readonly string[];
}

/**
 * Merges categories into one list of stocks. The categories take turns, each giving its next
 * most important stock, so that none is crowded out by others that overlap. The stocks picked
 * that way are then ordered by how many of the categories they are in.
 *
 * Symbols missing from `stocks`, such as those listed abroad, are passed over.
 */
export const buildCollection = (
  categories: readonly CategoryList[],
  stocks: readonly Stock[],
  limit: number
) => {
  const categoriesOf = new Map<string, CategoryId[]>();
  for (const { id, symbols } of categories) {
    for (const symbol of symbols) {
      categoriesOf.set(symbol, [...(categoriesOf.get(symbol) ?? []), id]);
    }
  }
  const known = new Map(
    stocks
      .filter(({ symbol }) => categoriesOf.has(symbol))
      .map((stock) => [stock.symbol, stock])
  );

  const lists = categories.map(({ symbols }) =>
    symbols.flatMap((symbol) => known.get(symbol) ?? [])
  );
  const longest = Math.max(...lists.map((list) => list.length));
  const picked = new Set<Stock>();
  for (let turn = 0; turn < longest; turn += 1) {
    for (const list of lists) {
      const stock = list[turn];
      if (stock && picked.size < limit) {
        picked.add(stock);
      }
    }
  }

  return [...picked]
    .map((stock) => ({
      ...stock,
      categories: categoriesOf.get(stock.symbol) ?? [],
    }))
    .toSorted((a, b) => b.categories.length - a.categories.length);
};
