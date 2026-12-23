import { describe, expect, test } from "bun:test";

import type { Bar, Snapshot } from "@/lib/api/queries";

import { RANGES, changeOver, valuesOf } from "./chart";
import type { Days } from "./chart";

const [WEEK, MONTH] = RANGES;

/** A day's bar as the API sends it: it starts at midnight in New York. */
const bar = (day: string, close: number): Bar => ({
  close,
  high: close,
  low: close,
  open: close,
  time: Date.parse(`${day}T05:00:00Z`),
});

/** A time of day in New York, in winter. */
const at = (day: string, time: string) => Date.parse(`${day}T${time}:00-05:00`);

/** A trade at a time of day in New York. */
const priceAt = (day: string, time: string, price: number): Snapshot => ({
  previousClose: null,
  price,
  symbol: "AAPL",
  time: at(day, time),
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

/** Friday the 18th is over: its bar ends at the close. */
const FRIDAY: Days = { bars: BARS, until: at("2026-12-18", "16:00") };

describe("while the session is open", () => {
  // Monday the 21st at noon. The bars reach a quarter of an hour back.
  const until = at("2026-12-21", "11:45");
  const open: Days = { bars: [...BARS, bar("2026-12-21", 111.5)], until };
  const snapshot = priceAt("2026-12-21", "12:00", 112);

  test("today is on the chart once, as the price of now", () => {
    expect(valuesOf(open, snapshot, WEEK)).toEqual([
      105, 106, 107, 108, 109, 112,
    ]);
  });

  test("a week is five trading days, counted from the close before them", () => {
    const values = valuesOf(open, snapshot, WEEK);
    // From the close of Monday the 14th to the price of Monday the 21st.
    expect(changeOver(values)).toBeCloseTo(112 / 105 - 1, 12);
  });

  test("before the API has a bar of today, the price is today's all the same", () => {
    expect(valuesOf({ bars: BARS, until }, snapshot, WEEK)).toEqual([
      105, 106, 107, 108, 109, 112,
    ]);
  });

  test("a trade that the bars already reach past leaves today's bar as it is", () => {
    // A stock that last traded at ten: the bar has seen that trade, and others since.
    const quiet = priceAt("2026-12-21", "10:00", 110);
    expect(valuesOf(open, quiet, WEEK)).toEqual([
      105, 106, 107, 108, 109, 111.5,
    ]);
  });
});

describe("at the weekend", () => {
  test("a trade from before the close does not take the place of the close", () => {
    // The closing auction came after it, and is in Friday's bar.
    for (const time of ["10:00", "15:59", "16:00"]) {
      const friday = priceAt("2026-12-18", time, 109.2);
      expect(valuesOf(FRIDAY, friday, WEEK)).toEqual([
        104, 105, 106, 107, 108, 109,
      ]);
    }
  });

  test("a trade after the close is still Friday's, and on the chart once", () => {
    const late = priceAt("2026-12-18", "19:30", 109.4);
    expect(valuesOf(FRIDAY, late, WEEK)).toEqual([
      104, 105, 106, 107, 108, 109.4,
    ]);
  });

  test("a bar of the day after the trade's stays: the bars are ahead of it", () => {
    // Monday before its session counts: the bars reach to Friday's close and no further.
    const monday: Days = {
      bars: [...BARS, bar("2026-12-21", 111.5)],
      until: FRIDAY.until,
    };
    const late = priceAt("2026-12-18", "19:30", 109.4);
    expect(valuesOf(monday, late, WEEK)).toEqual([
      105, 106, 107, 108, 109, 111.5,
    ]);
  });
});

describe("without a price", () => {
  test("the closes stand alone, the first of them as what the range is counted from", () => {
    for (const snapshot of [null, undefined]) {
      expect(valuesOf(FRIDAY, snapshot, WEEK)).toEqual([
        104, 105, 106, 107, 108, 109,
      ]);
    }
  });

  test("a price from days before the last bar adds nothing", () => {
    const stale = priceAt("2026-12-16", "10:00", 90);
    expect(valuesOf(FRIDAY, stale, WEEK)).toEqual([
      104, 105, 106, 107, 108, 109,
    ]);
  });
});

describe("with less history than the range", () => {
  const snapshot = priceAt("2026-12-21", "12:00", 112);

  test("the chart is as long as the history is", () => {
    expect(valuesOf(FRIDAY, snapshot, MONTH)).toHaveLength(11);
    expect(valuesOf(FRIDAY, null, MONTH)).toHaveLength(10);
  });

  test("a single value is no line, and has no change", () => {
    const none: Days = { bars: [], until: FRIDAY.until };
    const one: Days = { bars: [bar("2026-12-18", 109)], until: FRIDAY.until };
    expect(changeOver(valuesOf(none, snapshot, WEEK))).toBeNull();
    expect(changeOver(valuesOf(one, null, WEEK))).toBeNull();
    expect(changeOver(valuesOf(none, null, WEEK))).toBeNull();
  });
});
