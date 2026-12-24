import type { SearchSchemaInput } from "@tanstack/react-router";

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
  /** The symbol on the large chart. Without one, a list shows its first, and the scene none. */
  stock?: string | undefined;
}

/** What the address leaves out. */
export const DEFAULT_VIEW = { chart: "line", range: "1D" } satisfies View;

/**
 * Reads the address. Every key has a value, if only undefined: the router keeps whatever this
 * leaves out as it was written.
 */
export const readView = (
  search: { [Key in keyof View]?: unknown } & SearchSchemaInput
): View => ({
  chart: CHARTS.find((kind) => kind === search.chart) ?? DEFAULT_VIEW.chart,
  range: RANGES.find((known) => known === search.range) ?? DEFAULT_VIEW.range,
  stock: typeof search.stock === "string" ? search.stock : undefined,
});
