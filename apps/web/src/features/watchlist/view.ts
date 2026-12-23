import type { Range } from "@/lib/api/queries";

/* What the page shows, and how. It is kept in the address: see routes/_app.watchlist.tsx. */

export const RANGES = [
  "1D",
  "1W",
  "1M",
  "3M",
  "1Y",
  "5Y",
] as const satisfies readonly Range[];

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
  /** The symbol on the large chart. Without one, it is the first of the list. */
  stock?: string;
}

/** What the address leaves out. */
export const DEFAULT_VIEW: View = { chart: "line", range: "1D" };

/** Reads the address. Anything unknown in it is left out, and so is what is the default. */
export const readView = (search: Record<string, unknown>): Partial<View> => {
  const chart = CHARTS.find((kind) => kind === search.chart);
  const range = RANGES.find((known) => known === search.range);
  return {
    ...(chart && chart !== DEFAULT_VIEW.chart && { chart }),
    ...(range && range !== DEFAULT_VIEW.range && { range }),
    ...(typeof search.stock === "string" && { stock: search.stock }),
  };
};
