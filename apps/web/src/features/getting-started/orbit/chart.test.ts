import { describe, expect, test } from "bun:test";

import type { Bar, Snapshot } from "@/lib/api/queries";

import { RANGES, changeOver, valuesOf } from "./chart";

const [WEEK, MONTH] = RANGES;

/** A day's bar as the API sends it: it starts at midnight in New York. */
const bar = (day: string, close: number): Bar => ({
  close,
  high: close,
  low: close,
  open: close,
  time: Date.parse(`${day}T05:00:00Z`),
});

/** A trade at a time of day in New York, in winter. */
const priceAt = (day: string, time: string, price: number): Snapshot => ({
  previousClose: null,
  price,
  symbol: "AAPL",
  time: Date.parse(`${day}T${time}:00-05:00`),
});

// Two weeks of trading days, each closing a dollar above the one before.
const DAYS = [
  "2026-12-07",
  "2026-12-08",
  "2026-12-09",
  "2026-12-10",
  "2026-12-11",
  "2026-12-14",
  "2026-12-15",
  "2026-12-16",
  "2026-12-17",
  "2026-12-18",
];
const BARS = DAYS.map((day, index) => bar(day, 100 + index));

describe("while the session is open", () => {
  // Monday the 21st at noon. The API has an unfinished bar of that day by then.
  const bars = [...BARS, bar("2026-12-21", 111.5)];
  const snapshot = priceAt("2026-12-21", "12:00", 112);

  test("today is on the chart once, as the price of now", () => {
    expect(valuesOf(bars, snapshot, WEEK)).toEqual([
      105, 106, 107, 108, 109, 112,
    ]);
  });

  test("a week is five trading days, counted from the close before them", () => {
    const values = valuesOf(bars, snapshot, WEEK);
    // From the close of Monday the 14th to the price of Monday the 21st.
    expect(changeOver(values)).toBeCloseTo(112 / 105 - 1, 12);
  });

  test("before the API has a bar of today, the price is today's all the same", () => {
    expect(valuesOf(BARS, snapshot, WEEK)).toEqual([
      105, 106, 107, 108, 109, 112,
    ]);
  });
});

describe("at the weekend", () => {
  // The last trade was on Friday the 18th, and so is the last bar.
  const friday = priceAt("2026-12-18", "15:59", 109.2);

  test("Friday is on the chart once, and the week starts at the Friday before", () => {
    expect(valuesOf(BARS, friday, WEEK)).toEqual([
      104, 105, 106, 107, 108, 109.2,
    ]);
  });

  test("a trade after the close is still Friday's", () => {
    const late = priceAt("2026-12-18", "19:30", 109.4);
    expect(valuesOf(BARS, late, WEEK).at(-1)).toBe(109.4);
    expect(valuesOf(BARS, late, WEEK)).toHaveLength(6);
  });
});

describe("without a price", () => {
  test("the closes stand alone, the first of them as what the range is counted from", () => {
    for (const snapshot of [null, undefined]) {
      expect(valuesOf(BARS, snapshot, WEEK)).toEqual([
        104, 105, 106, 107, 108, 109,
      ]);
    }
  });

  test("a price from before the last bar adds nothing: the bars are newer", () => {
    const stale = priceAt("2026-12-16", "10:00", 90);
    expect(valuesOf(BARS, stale, WEEK)).toEqual([104, 105, 106, 107, 108, 109]);
  });
});

describe("with less history than the range", () => {
  test("the chart is as long as the history is", () => {
    const snapshot = priceAt("2026-12-21", "12:00", 112);
    expect(valuesOf(BARS, snapshot, MONTH)).toHaveLength(11);
    expect(valuesOf(BARS, null, MONTH)).toHaveLength(10);
  });

  test("a single value is no line, and has no change", () => {
    const snapshot = priceAt("2026-12-21", "12:00", 112);
    expect(changeOver(valuesOf([], snapshot, WEEK))).toBeNull();
    expect(
      changeOver(valuesOf([bar("2026-12-18", 109)], null, WEEK))
    ).toBeNull();
    expect(changeOver(valuesOf([], null, WEEK))).toBeNull();
  });
});
