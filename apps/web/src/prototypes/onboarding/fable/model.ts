import { CATEGORIES, changeOf, collect, stocksIn } from "../data";
import type { Category, CollectedStock, Stock } from "../data";

export type Step = 1 | 2;

/** How one stock moved since the previous close, ready to draw and to read. */
export interface Move {
  dir: "down" | "flat" | "up";
  /** Height of its bar in blocks, 0 to 4. */
  level: number;
  /** "+1.24%", with a real minus sign for a loss. */
  text: string;
}

/** A chosen category with the stocks listed under it, most important first. */
export interface Section {
  category: Category;
  /** Every stock of the category, for its bars. */
  members: Stock[];
  /** The ones listed here: a stock in several chosen categories is listed once. */
  stocks: CollectedStock[];
}

const HUNDREDTHS_OF_A_PERCENT = 10_000;
/** Upper bounds of bar levels 1 to 3, in hundredths of a percent. Beyond the last is level 4. */
const LEVEL_BOUNDS = [100, 200, 400];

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

const FLAT: Move = { dir: "flat", level: 0, text: "No change known" };

export const moveOf = (stock: Stock): Move => {
  const change = changeOf(stock);
  if (change === null) {
    return FLAT;
  }
  // Rounded as it is shown, so that a bar never disagrees with the figure beside it.
  const rounded = Math.round(change * HUNDREDTHS_OF_A_PERCENT);
  const size = Math.abs(rounded);
  const text = percent
    .format(rounded / HUNDREDTHS_OF_A_PERCENT)
    .replace("-", "−");
  if (size === 0) {
    return { dir: "flat", level: 0, text };
  }
  const level = LEVEL_BOUNDS.filter((bound) => size > bound).length + 1;
  return { dir: rounded > 0 ? "up" : "down", level, text };
};

export const priceOf = ({ price }: Stock) =>
  price === null ? "No price" : dollars.format(price);

export const listOf = (names: readonly string[]) => list.format(names);

export const stocksText = (count: number) =>
  `${count} ${count === 1 ? "stock" : "stocks"}`;

/** "9 up, 3 down", and the flat ones when there are any. */
export const tallyOf = (stocks: readonly Stock[]) => {
  const moves = stocks.map(moveOf);
  const count = (dir: Move["dir"]) =>
    moves.filter((move) => move.dir === dir).length;
  const flat = count("flat");
  const parts = [`${count("up")} up`, `${count("down")} down`];
  if (flat > 0) {
    parts.push(`${flat} flat`);
  }
  return parts.join(", ");
};

const PREVIEWED = 3;

/** "NVDA, TSM, AMD and 9 more": what is inside a category, before it is chosen. */
export const previewOf = (stocks: readonly Stock[]) => {
  const first = stocks.slice(0, PREVIEWED).map(({ symbol }) => symbol);
  const rest = stocks.length - first.length;
  return rest > 0 ? `${first.join(", ")} and ${rest} more` : first.join(", ");
};

/** How many stocks each section opens with: more of each when fewer were chosen. */
export const firstFew = (chosen: number) => {
  if (chosen <= 1) {
    return 8;
  }
  if (chosen === 2) {
    return 6;
  }
  return chosen <= 4 ? 4 : 3;
};

export const chosenIn = (ids: ReadonlySet<string>) =>
  CATEGORIES.filter(({ id }) => ids.has(id));

/**
 * One section per chosen category. A stock that is in several of them goes to the one that
 * ranks it highest, and carries the names of the others.
 */
export const sectionsOf = (chosen: readonly Category[]): Section[] => {
  const all = collect(chosen, Number.POSITIVE_INFINITY);
  return chosen.map((category) => ({
    category,
    members: stocksIn(category),
    stocks: all.filter(({ categories }) => categories[0] === category.id),
  }));
};

const NAMES = new Map(CATEGORIES.map(({ id, name }) => [id, name]));

/** The other chosen categories a stock is in, by name. */
export const alsoIn = ({ categories }: CollectedStock) =>
  categories.slice(1).flatMap((id) => NAMES.get(id) ?? []);

const STOCKS = new Map(
  CATEGORIES.flatMap(stocksIn).map((stock) => [stock.symbol, stock])
);

export const stocksBy = (symbols: readonly string[]) =>
  symbols.flatMap((symbol) => STOCKS.get(symbol) ?? []);
