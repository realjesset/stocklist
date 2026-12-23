import type { Category, Stock } from "@/lib/api/queries";
import { BLANK, changeOf, toMove } from "@/lib/stocks/figures";
import type { Move } from "@/lib/stocks/figures";
import type { Prices } from "@/lib/stocks/prices";

/*
 * What the page works out from the API's answers. Nothing in here loads or stores anything.
 */

/** A chosen category with the stocks listed under it, most important first. */
export interface Section {
  category: Category;
  /**
   * A stock in several chosen categories is listed once, under the one that ranks it highest.
   * Null when the category could not be loaded.
   */
  stocks: readonly Stock[] | null;
}

/** How a category's stocks did together. */
export interface Performance {
  /** The plain mean of their changes: no stock weighs more than another. */
  average: Move;
  down: number;
  flat: number;
  up: number;
}

const list = new Intl.ListFormat("en-US", {
  style: "long",
  type: "conjunction",
});

/** Null when none of the stocks has a change to go by: still loading, or without prices. */
export const performanceOf = (
  stocks: readonly Stock[],
  prices: Prices
): Performance | null => {
  const changes = stocks.flatMap(
    ({ symbol }) => changeOf(prices.get(symbol)) ?? []
  );
  if (changes.length === 0) {
    return null;
  }
  const moves = changes.map(toMove);
  const count = (dir: Move["dir"]) =>
    moves.filter((move) => move.dir === dir).length;
  const sum = changes.reduce((total, change) => total + change, 0);
  return {
    average: toMove(sum / changes.length),
    down: count("down"),
    flat: count("flat"),
    up: count("up"),
  };
};

export const listOf = (names: readonly string[]) => list.format(names);

export const isAnyIn = (stocks: readonly Stock[], picked: readonly string[]) =>
  stocks.some(({ symbol }) => picked.includes(symbol));

const PREVIEWED = 3;

/** "NVDA, TSM, AMD and 9 more": what is inside a category, before it is chosen. */
export const previewOf = (stocks: readonly Stock[]) => {
  const first = stocks.slice(0, PREVIEWED).map(({ symbol }) => symbol);
  const rest = stocks.length - first.length;
  return rest > 0 ? `${first.join(", ")} and ${rest} more` : first.join(", ");
};

/** One section per chosen category. On a tie, a stock goes to the category that is shown first. */
export const sectionsOf = (chosen: readonly Category[]): Section[] => {
  const best = new Map<string, { id: string; place: number }>();
  for (const { id, stocks } of chosen) {
    for (const [place, { symbol }] of (stocks ?? []).entries()) {
      if (place < (best.get(symbol)?.place ?? Infinity)) {
        best.set(symbol, { id, place });
      }
    }
  }
  return chosen.map((category) => ({
    category,
    stocks:
      category.stocks?.filter(
        ({ symbol }) => best.get(symbol)?.id === category.id
      ) ?? null,
  }));
};

/** The stocks behind picks. One the API does not know, or not yet, goes by its symbol alone. */
export const stocksBy = (
  symbols: readonly string[],
  stocks: ReadonlyMap<string, Stock>
): Stock[] =>
  symbols.map(
    (symbol) => stocks.get(symbol) ?? { exchange: "", name: BLANK, symbol }
  );

/** Picks that are in none of the sections: their category is not chosen, or did not load. */
export const orphansOf = (
  picked: readonly string[],
  sections: readonly Section[]
) => {
  const shown = new Set(
    sections.flatMap(({ stocks }) => stocks ?? []).map(({ symbol }) => symbol)
  );
  return picked.filter((symbol) => !shown.has(symbol));
};
