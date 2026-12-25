import type { SearchSchemaInput } from "@tanstack/react-router";

import type { Range } from "@/lib/api/queries";
import { isSymbol } from "@/lib/stocks/symbol";

/* Which stock is open, and how charts are drawn. It is kept in the address: `useView`. */

export const RANGES = [
  "1D",
  "1W",
  "1M",
  "3M",
  "1Y",
  "5Y",
] as const satisfies readonly Range[];

/** Left out on a phone, unless it is the one that is on: a link can lead to it. */
const WIDE_ONLY: ReadonlySet<Range> = new Set<Range>(["3M", "5Y"]);
/** The same as Tailwind's `sm`. */
export const ALL_RANGES = "(min-width: 40rem)";

/** The ranges there is room to offer. */
export const rangesFor = (hasRoom: boolean, on?: Range) =>
  RANGES.filter((range) => hasRoom || range === on || !WIDE_ONLY.has(range));

/** For what only has to know at that moment. */
export const rangesShown = () =>
  rangesFor(window.matchMedia(ALL_RANGES).matches);

export const RANGE_NAMES: Record<Range, string> = {
  "1D": "Last trading day",
  "1W": "Past week",
  "1M": "Past month",
  "3M": "Past 3 months",
  "1Y": "Past year",
  "5Y": "Past 5 years",
};

const CHARTS = ["line", "candles"] as const;
export type ChartKind = (typeof CHARTS)[number];

export interface View {
  chart: ChartKind;
  range: Range;
  /** The open stock, by its symbol. It does not have to be on the watchlist. */
  stock?: string | undefined;
}

/** The `id` of the open stock's name: it names the drawer, and on a large window the search leads there. */
export const OPEN_STOCK_ID = "open-stock";

/** The `id` of the open stock's chart, where the keyboard reads it. */
export const OPEN_CHART_ID = "open-chart";

/** What the address leaves out. */
export const DEFAULT_VIEW = { chart: "line", range: "1D" } satisfies View;

/** People type addresses too, and in small letters. */
const readSymbol = (value: unknown) => {
  const symbol = typeof value === "string" ? value.toUpperCase() : "";
  return isSymbol(symbol) ? symbol : undefined;
};

/**
 * Reads the address. Every key has a value, if only undefined: the router keeps whatever this
 * leaves out as it was written.
 */
export const readView = (
  search: { [Key in keyof View]?: unknown } & SearchSchemaInput
): View => ({
  chart: CHARTS.find((kind) => kind === search.chart) ?? DEFAULT_VIEW.chart,
  range: RANGES.find((known) => known === search.range) ?? DEFAULT_VIEW.range,
  stock: readSymbol(search.stock),
});
