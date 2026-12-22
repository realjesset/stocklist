import { CATEGORIES, changeOf, collect, stocksIn } from "./data";
import type { Category, CollectedStock, Stock } from "./data";

/** A change since the previous close, ready to draw and to read. */
export interface Move {
  dir: "down" | "flat" | "up";
  /** "+1.24%", with a real minus sign for a loss. */
  text: string;
}

/** A chosen category with the stocks listed under it, most important first. */
export interface Section {
  category: Category;
  /** A stock in several chosen categories is listed once, under the one that ranks it highest. */
  stocks: CollectedStock[];
}

/** How a category's stocks did together. */
export interface Performance {
  /** The plain mean of their changes: no stock weighs more than another. */
  average: Move;
  down: number;
  flat: number;
  up: number;
}

const HUNDREDTHS_OF_A_PERCENT = 10_000;

const percent = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
  signDisplay: "exceptZero",
  style: "percent",
});
const dollars = new Intl.NumberFormat("en-US", {
  currency: "USD",
  style: "currency",
});
const list = new Intl.ListFormat("en-US", {
  style: "long",
  type: "conjunction",
});

const FLAT: Move = { dir: "flat", text: "No change known" };

const toMove = (change: number): Move => {
  // Rounded as it is shown, so that a colour never disagrees with the figure it is on.
  const rounded = Math.round(change * HUNDREDTHS_OF_A_PERCENT);
  const text = percent
    .format(rounded / HUNDREDTHS_OF_A_PERCENT)
    .replace("-", "−");
  if (rounded === 0) {
    return { dir: "flat", text };
  }
  return { dir: rounded > 0 ? "up" : "down", text };
};

export const moveOf = (stock: Stock): Move => {
  const change = changeOf(stock);
  return change === null ? FLAT : toMove(change);
};

const TONES: Record<Move["dir"], string> = {
  down: "text-destructive",
  flat: "text-muted-foreground",
  up: "text-chart-1",
};

export const toneOf = ({ dir }: Move) => TONES[dir];

export const performanceOf = (stocks: readonly Stock[]): Performance => {
  const changes = stocks.flatMap((stock) => changeOf(stock) ?? []);
  const moves = changes.map(toMove);
  const count = (dir: Move["dir"]) =>
    moves.filter((move) => move.dir === dir).length;
  const sum = changes.reduce((total, change) => total + change, 0);
  return {
    average: changes.length === 0 ? FLAT : toMove(sum / changes.length),
    down: count("down"),
    flat: count("flat"),
    up: count("up"),
  };
};

export const priceOf = ({ price }: Stock) =>
  price === null ? "No price" : dollars.format(price);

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

const CATEGORY_STOCKS = new Map(
  CATEGORIES.map((category) => [category.id, stocksIn(category)])
);

/** The same list every time, so that what is drawn from it need not be drawn again. */
export const categoryStocks = ({ id }: Category): readonly Stock[] =>
  CATEGORY_STOCKS.get(id) ?? [];

/** How many stocks each category opens with: more of each when fewer were chosen. */
export const firstFew = (chosen: number) => {
  if (chosen <= 1) {
    return 8;
  }
  return chosen === 2 ? 6 : 4;
};

const chosenIn = (ids: ReadonlySet<string>) =>
  CATEGORIES.filter(({ id }) => ids.has(id));

/**
 * One section per chosen category. A stock that is in several of them goes to the one that
 * ranks it highest.
 */
export const sectionsOf = (ids: ReadonlySet<string>): Section[] => {
  const chosen = chosenIn(ids);
  const all = collect(chosen);
  return chosen.map((category) => ({
    category,
    stocks: all.filter(({ categories }) => categories[0] === category.id),
  }));
};

const STOCKS = new Map(
  CATEGORIES.flatMap(stocksIn).map((stock) => [stock.symbol, stock])
);

/** Of these ids, the ones that there is still a category for. */
export const knownCategories = (ids: readonly string[]): ReadonlySet<string> =>
  new Set(ids.filter((id) => CATEGORIES.some((known) => known.id === id)));

/** Of these symbols, the ones that there is still a stock for. */
export const knownSymbols = (symbols: readonly string[]) =>
  symbols.filter((symbol) => STOCKS.has(symbol));

export const stocksBy = (symbols: readonly string[]) =>
  symbols.flatMap((symbol) => STOCKS.get(symbol) ?? []);

/** Picked from a category that is no longer chosen. */
export const orphansOf = (
  picked: readonly string[],
  sections: readonly Section[]
) =>
  stocksBy(
    picked.filter(
      (symbol) =>
        !sections.some(({ category }) => category.symbols.includes(symbol))
    )
  );
