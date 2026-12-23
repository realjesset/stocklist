import type { Category, Prices, Snapshot, Stock } from "@/lib/api/queries";

/*
 * What the page works out from the API's answers. Nothing in here loads or stores anything.
 *
 * A snapshot is undefined while prices load, and null for a stock that has none.
 */

/** A change since the previous close, ready to draw and to read. */
export interface Move {
  dir: "down" | "flat" | "up";
  /** "+1.24%", with a real minus sign for a loss. */
  text: string;
}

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

/** Takes up the line that a figure will be on, so that nothing moves when it comes. */
const BLANK = "\u00A0";

const flat = (text: string): Move => ({ dir: "flat", text });

const toMove = (change: number): Move => {
  // Rounded as it is shown, so that a colour never disagrees with the figure it is on.
  const rounded = Math.round(change * HUNDREDTHS_OF_A_PERCENT);
  const text = percent
    .format(rounded / HUNDREDTHS_OF_A_PERCENT)
    .replace("-", "−");
  if (rounded === 0) {
    return flat(text);
  }
  return { dir: rounded > 0 ? "up" : "down", text };
};

export const snapshotIn = (prices: Prices | undefined, symbol: string) =>
  prices && (prices.get(symbol) ?? null);

/** Change since the previous close, as a fraction. Null when either price is unknown. */
const changeOf = (snapshot: Snapshot | null | undefined) =>
  snapshot && snapshot.previousClose !== null
    ? snapshot.price / snapshot.previousClose - 1
    : null;

export const moveOf = (snapshot: Snapshot | null | undefined): Move => {
  // Without a price, the line above says so already.
  if (!snapshot) {
    return flat(BLANK);
  }
  const change = changeOf(snapshot);
  return change === null ? flat("No change known") : toMove(change);
};

export const priceOf = (snapshot: Snapshot | null | undefined) => {
  if (snapshot === undefined) {
    return BLANK;
  }
  return snapshot === null ? "No price" : dollars.format(snapshot.price);
};

const TONES: Record<Move["dir"], string> = {
  down: "text-destructive",
  flat: "text-muted-foreground",
  up: "text-chart-1",
};

export const toneOf = ({ dir }: Move) => TONES[dir];

/** Null when none of the stocks has a change to go by: still loading, or without prices. */
export const performanceOf = (
  stocks: readonly Stock[],
  prices: Prices | undefined
): Performance | null => {
  const changes = stocks.flatMap(
    ({ symbol }) => changeOf(prices?.get(symbol)) ?? []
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

/** How many stocks each category opens with: more of each when fewer were chosen. */
export const firstFew = (chosen: number) => {
  if (chosen <= 1) {
    return 8;
  }
  return chosen === 2 ? 6 : 4;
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
    (symbol) => stocks.get(symbol) ?? { exchange: "", name: "", symbol }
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
