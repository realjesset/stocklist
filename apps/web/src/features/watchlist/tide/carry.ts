import type { View } from "@/features/stock/view";

export type Carried = Pick<View, "chart" | "range">;

/**
 * On a small window an open stock is a step of its own, and closing it goes one step back: to
 * the address from before, with the range and the kind of chart of then. In the scene those are
 * the page's own, so what was chosen beside the open stock stays. Nothing where there is nothing
 * to carry over.
 */
export const carriedBack = (before: View, now: View): Carried | undefined =>
  before.stock !== undefined &&
  now.stock === undefined &&
  (before.chart !== now.chart || before.range !== now.range)
    ? { chart: before.chart, range: before.range }
    : undefined;
