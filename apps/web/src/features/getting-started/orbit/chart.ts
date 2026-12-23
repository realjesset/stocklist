import type { Bar, Snapshot } from "@/lib/api/queries";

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

/**
 * The closes that end at the price of now, each trading day once. A day's bar that came before
 * the price of the same day makes way for it: while the day's session is open the bar is not
 * finished, and after it the price is the one that the card shows. A price that is older than
 * the bars adds nothing to them.
 */
const closesOf = (
  bars: readonly Bar[],
  snapshot: Snapshot | null | undefined
) => {
  const closes = bars.map(({ close }) => close);
  const last = bars.at(-1);
  if (!snapshot || !last) {
    return closes;
  }
  const day = dayOf(snapshot.time);
  const lastDay = dayOf(last.time);
  if (lastDay > day) {
    return closes;
  }
  return [...(lastDay === day ? closes.slice(0, -1) : closes), snapshot.price];
};

/**
 * What the chart of a range shows, oldest first: where the price stood that many trading days
 * ago, and every day since. With `bars` by the day and oldest first; fewer of them make a
 * shorter chart.
 */
export const valuesOf = (
  bars: readonly Bar[],
  snapshot: Snapshot | null | undefined,
  { days }: Range
) => closesOf(bars, snapshot).slice(-(days + 1));

/** From the first of the values to the last, as a fraction. Null when there is no line to draw. */
export const changeOver = (values: readonly number[]) => {
  const [first] = values;
  const last = values.at(-1);
  return first !== undefined && last !== undefined && values.length > 1
    ? last / first - 1
    : null;
};
