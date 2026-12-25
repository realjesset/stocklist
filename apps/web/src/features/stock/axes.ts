import type { Range } from "@/lib/api/queries";

import type { Point } from "./figures";
import type { ChartKind } from "./view";

/* What the large chart writes beside its lines: round prices up the side, times along the bottom. */

const dollars = new Intl.NumberFormat("en-US", {
  currency: "USD",
  style: "currency",
});
const wholeDollars = new Intl.NumberFormat("en-US", {
  currency: "USD",
  maximumFractionDigits: 0,
  style: "currency",
});

export const dollarsOf = (price: number) => dollars.format(price);

const ROUND_STEPS = [1, 2, 5, 10];
/** About this many dashed lines across the chart. */
const LINES = 4;
/** Closer together than a cent, two lines would have the same price beside them. */
const LEAST_STEP = 0.01;
/** In steps: a price that is on a line in dollars can be just off it as a fraction. */
const ROUNDING = 1e-6;

/** Round prices between the lowest and the highest, each with the text to write beside it. */
export const priceLines = (low: number, high: number) => {
  if (high <= low) {
    return [];
  }
  const rough = Math.max(LEAST_STEP, (high - low) / LINES);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step =
    ROUND_STEPS.map((times) => times * power).find((round) => round >= rough) ??
    power * 10;
  const format = step < 1 ? dollars : wholeDollars;
  const first = Math.ceil(low / step - ROUNDING);
  const last = Math.floor(high / step + ROUNDING);
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => {
    const price = (first + index) * step;
    return { price, text: format.format(price) };
  });
};

/** Market times are New York's, wherever the page is read. */
const newYork = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    ...options,
  });

/** Along the bottom: a label goes wherever this text changes from one bar to the next. */
const MARKS: Record<Range, Intl.DateTimeFormat> = {
  "1D": newYork({ hour: "numeric" }),
  "1M": newYork({ day: "numeric", month: "short" }),
  "1W": newYork({ weekday: "short" }),
  "1Y": newYork({ month: "short" }),
  "3M": newYork({ month: "short" }),
  "5Y": newYork({ year: "numeric" }),
};

/** How one bar's time is read out. */
const MOMENTS: Record<Range, Intl.DateTimeFormat> = {
  "1D": newYork({ hour: "numeric", minute: "2-digit" }),
  "1M": newYork({ day: "numeric", month: "short", weekday: "short" }),
  "1W": newYork({ hour: "numeric", minute: "2-digit", weekday: "short" }),
  "1Y": newYork({ day: "numeric", month: "short", year: "numeric" }),
  "3M": newYork({ day: "numeric", month: "short", weekday: "short" }),
  "5Y": newYork({ month: "long", year: "numeric" }),
};

const LAST_TRADE = newYork({
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  month: "short",
});

/** Ranges whose bars are shorter than a day: their times of day need a place. */
export const WITHIN_A_DAY: readonly Range[] = ["1D", "1W"];

/** At most so many labels for the bottom of the chart, each at the bar it starts with. */
export const timeLabels = (
  bars: readonly Point[],
  range: Range,
  most: number
) => {
  const groups: { start: number; text: string }[] = [];
  for (const [index, { time }] of bars.entries()) {
    const text = MARKS[range].format(time);
    if (text !== groups.at(-1)?.text) {
      groups.push({ start: index, text });
    }
  }
  // A first one that is cut short would be named for a time before it begins.
  const [, second, third] = groups;
  const cut =
    second !== undefined &&
    third !== undefined &&
    second.start < third.start - second.start;
  const whole = cut ? groups.slice(1) : groups;
  const every = Math.ceil(whole.length / most);
  return whole.filter((_, index) => index % every === 0);
};

/** When a bar was, or the first and the last of several put together. */
const whenOf = ({ time, until }: Point, range: Range) => {
  const moment =
    until === undefined
      ? MOMENTS[range].format(time)
      : MOMENTS[range].formatRange(time, until);
  if (range !== "1Y") {
    return moment;
  }
  return `${until === undefined ? "Week" : "Weeks"} of ${moment}`;
};

/** One bar in words: when it was, and what the price did. */
export const readingOf = (bar: Point, kind: ChartKind, range: Range) => {
  if (bar.isLastTrade === true) {
    return {
      figures: [{ name: "", text: dollarsOf(bar.close) }],
      when: `Last trade, ${LAST_TRADE.format(bar.time)}`,
    };
  }
  return {
    figures:
      kind === "candles"
        ? [
            { name: "Open", text: dollarsOf(bar.open) },
            { name: "High", text: dollarsOf(bar.high) },
            { name: "Low", text: dollarsOf(bar.low) },
            { name: "Close", text: dollarsOf(bar.close) },
          ]
        : [{ name: "", text: dollarsOf(bar.close) }],
    when: whenOf(bar, range),
  };
};
