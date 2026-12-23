import type { Snapshot, StockHistory } from "@/lib/api/queries";

/* What a card's chart is drawn from: the closes of the days before, and the price of now. */

/** How far back the chart goes, in trading days. */
export const RANGES = [
  { days: 5, label: "1W", name: "past week" },
  { days: 21, label: "1M", name: "past month" },
  { days: 63, label: "3M", name: "past 3 months" },
] as const;
export type Range = (typeof RANGES)[number];

const newYorkDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York",
});
/** The trading day a moment belongs to, as YYYY-MM-DD. */
const dayOf = (time: number) => newYorkDate.format(time);

/** The bars of a stock by the day, oldest first, and how far they reach. */
export type Days = Pick<StockHistory, "bars" | "until">;

/**
 * The closes that end at the price of now, each trading day once. The price joins them only
 * when it is newer than the bars reach, as on the watchlist (features/watchlist/figures.ts): an
 * older trade is in them already, and a finished day's bar ends at the closing auction, which
 * the price may not have seen. The watchlist adds the price as a point of its own. Here it
 * takes the place of its day's bar, which is not finished while the session is open: a day is
 * on this chart once.
 */
const closesOf = (
  { bars, until }: Days,
  snapshot: Snapshot | null | undefined
) => {
  const closes = bars.map(({ close }) => close);
  const last = bars.at(-1);
  if (!snapshot || !last || snapshot.time <= until) {
    return closes;
  }
  const day = dayOf(snapshot.time);
  const lastDay = dayOf(last.time);
  // A trade after one day's close, and a bar of the next day already: the bars are ahead.
  if (lastDay > day) {
    return closes;
  }
  return [...(lastDay === day ? closes.slice(0, -1) : closes), snapshot.price];
};

/**
 * What the chart of a range shows, oldest first: where the price stood that many trading days
 * ago, and every day since. Fewer bars make a shorter chart.
 */
export const valuesOf = (
  history: Days,
  snapshot: Snapshot | null | undefined,
  { days }: Range
) => closesOf(history, snapshot).slice(-(days + 1));

/** From the first of the values to the last, as a fraction. Null when there is no line to draw. */
export const changeOver = (values: readonly number[]) => {
  const [first] = values;
  const last = values.at(-1);
  return first !== undefined && last !== undefined && values.length > 1
    ? last / first - 1
    : null;
};
