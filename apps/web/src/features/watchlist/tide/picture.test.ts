import { describe, expect, test } from "bun:test";

import { NO_CHANGE, changeIn, figuresOf } from "@/features/stock/figures";
import type { Holding } from "@/features/stock/stocks";
import { RANGES } from "@/features/stock/view";
import type { Range } from "@/lib/api/queries";
import { toMove } from "@/lib/stocks/figures";

import { countOf, labelOf, pictureOf, shortOf } from "./picture";

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 23, 18);

/** A stock that closed at 100 before, opened its bars at `open`, and trades at `price`. */
const stockOf = (
  symbol: string,
  range: Range,
  { open = 80, price = 110 }: { open?: number; price?: number } = {}
): Holding => ({
  failed: false,
  history: {
    bars: [
      { close: 90, high: 95, low: 75, open, time: NOW - 30 * DAY },
      { close: 100, high: 105, low: 85, open: 90, time: NOW - DAY },
    ],
    symbol,
    until: NOW - DAY,
  },
  isKnown: true,
  name: `${symbol} Inc.`,
  range,
  snapshot: { previousClose: 100, price, symbol, time: NOW },
  symbol,
  trade: undefined,
});

/** Its block of bars has not come: nothing is known but the price. */
const waiting = (stock: Holding): Holding => ({ ...stock, history: undefined });

/** Its block could not be fetched. */
const lost = (stock: Holding): Holding => ({
  ...stock,
  failed: true,
  history: null,
});

describe("changeIn", () => {
  test("is the change that the rows and the chart show, over every range", () => {
    for (const range of RANGES) {
      const stock = stockOf("A", range);
      expect(changeIn(stock, range)).toBe(figuresOf(stock).change);
      expect(changeIn(waiting(stock), range)).toBe(
        figuresOf(waiting(stock)).change
      );
      const newer = { ...stock, trade: { price: 120, time: NOW + 1000 } };
      expect(changeIn(newer, range)).toBe(figuresOf(newer).change);
      const none = { ...stock, history: null, snapshot: null };
      expect(changeIn(none, range)).toBe(figuresOf(none).change);
    }
  });

  test("loads for as long as the bars are those of another range", () => {
    expect(changeIn(stockOf("A", "1W"), "1Y")).toBeUndefined();
    // A day is counted from the prices, whatever the bars are of.
    expect(changeIn(stockOf("A", "1W"), "1D")).toBeCloseTo(0.1, 10);
  });

  test("is not known when it is counted from a price of 0", () => {
    expect(changeIn(stockOf("A", "1Y", { open: 0 }), "1Y")).toBeNull();
    const stock = stockOf("A", "1D");
    const free = {
      ...stock,
      snapshot: { previousClose: 0, price: 0, symbol: "A", time: NOW },
    };
    expect(changeIn(free, "1D")).toBeNull();
  });

  test("is not known in the chart of such a stock either", () => {
    const year = figuresOf(stockOf("A", "1Y", { open: 0 }));
    expect(year.change).toBeNull();
    expect(year.move).toBe(NO_CHANGE);
    for (const price of [0, 110]) {
      const day = figuresOf({
        ...stockOf("A", "1D"),
        snapshot: { previousClose: 0, price, symbol: "A", time: NOW },
      });
      expect(day.change).toBeNull();
      expect(day.move).toBe(NO_CHANGE);
    }
  });
});

describe("pictureOf", () => {
  const symbols = ["A", "B", "C"];
  const day = symbols.map((symbol) => stockOf(symbol, "1D"));

  test("is of one range while the blocks of another come in any order", () => {
    const before = pictureOf(undefined, "1D", day);
    expect(before.partial).toBe(false);
    // The last block is first, and the first still has the bars from before.
    const some = [
      stockOf("A", "1D"),
      waiting(stockOf("B", "1Y")),
      stockOf("C", "1Y"),
    ];
    expect(pictureOf(before, "1Y", some)).toBe(before);
    const all = symbols.map((symbol) => stockOf(symbol, "1Y"));
    const after = pictureOf(before, "1Y", all);
    expect(after.range).toBe("1Y");
    expect(after.partial).toBe(false);
    expect(after.floating.map(({ change }) => change)).toEqual(
      all.map((stock) => figuresOf(stock).change)
    );
  });

  test("says so while an average is of some of them only", () => {
    const known = stockOf("A", "1Y", { price: 120 });
    const some = [
      known,
      waiting(stockOf("B", "1Y")),
      waiting(stockOf("C", "1Y")),
    ];
    const first = pictureOf(undefined, "1Y", some);
    expect(first.partial).toBe(true);
    expect(first.range).toBe("1Y");
    expect(first.average).toBe(figuresOf(known).change ?? 0);
    expect(first.floating.map(({ change }) => change).slice(1)).toEqual([
      undefined,
      undefined,
    ]);
    // Nothing whole to keep: another range is shown at once, and no change of the one before.
    const next = pictureOf(first, "1M", [
      waiting(stockOf("A", "1M")),
      stockOf("B", "1M"),
      stockOf("C", "1Y"),
    ]);
    expect(next.range).toBe("1M");
    expect(next.floating.map(({ change }) => change === undefined)).toEqual([
      true,
      false,
      true,
    ]);
  });

  test("has no final average while bars that it is counted from failed", () => {
    const before = pictureOf(undefined, "1D", day);
    // Still on its way: the day stays.
    const coming = [
      stockOf("A", "1Y"),
      lost(stockOf("B", "1Y")),
      waiting(stockOf("C", "1Y")),
    ];
    expect(pictureOf(before, "1Y", coming)).toBe(before);
    // All that will come has: the year is shown, and its average is of two of the three.
    const some = [...coming.slice(0, 2), stockOf("C", "1Y")];
    const failed = pictureOf(before, "1Y", some);
    expect(failed.range).toBe("1Y");
    expect(failed.partial).toBe(true);
    expect(failed.floating[1]?.change).toBeNull();
    expect(failed.average).toBe(figuresOf(stockOf("A", "1Y")).change ?? 0);
    expect(pictureOf(failed, "1Y", [...some])).toBe(failed);
    // With none of them it is not known, and not on its way.
    const none = pictureOf(failed, "1Y", some.map(lost));
    expect(none.partial).toBe(true);
    expect(none.average).toBeNull();
    // Asked again: it loads, and then it is whole.
    const again = pictureOf(failed, "1Y", [
      some[0] ?? stockOf("A", "1Y"),
      waiting(stockOf("B", "1Y")),
      some[2] ?? stockOf("C", "1Y"),
    ]);
    expect(again.floating[1]?.change).toBeUndefined();
    const whole = pictureOf(
      again,
      "1Y",
      symbols.map((symbol) => stockOf(symbol, "1Y"))
    );
    expect(whole.partial).toBe(false);
    // A day is counted from the prices: the bars take nothing from it.
    expect(pictureOf(undefined, "1D", day.map(lost)).partial).toBe(false);
  });

  test("tells nothing known from still loading", () => {
    const none = day.map((stock) => ({ ...stock, snapshot: null }));
    expect(pictureOf(undefined, "1D", none).average).toBeNull();
    const loading = day.map((stock) => ({ ...stock, snapshot: undefined }));
    expect(pictureOf(undefined, "1D", loading).average).toBeUndefined();
  });

  test("is the very same for the same news, and another for another list", () => {
    const before = pictureOf(undefined, "1D", day);
    expect(pictureOf(before, "1D", [...day])).toBe(before);
    expect(pictureOf(before, "1Y", day.slice(1).map(waiting)).range).toBe("1Y");
  });
});

describe("what is written", () => {
  test("has whole percents from what reads 100% on, with a real minus", () => {
    expect(shortOf(toMove(0.99999), 0.99999)).toBe("+100%");
    expect(shortOf(toMove(0.9994), 0.9994)).toBe("+99.94%");
    expect(shortOf(toMove(-1), -1)).toBe("−100%");
    expect(shortOf(toMove(12.456), 12.456)).toBe("+1,246%");
    expect(shortOf(NO_CHANGE, null)).toBe("–");
    expect(shortOf(undefined, undefined)).toBe("…");
  });

  test("counts what is known", () => {
    expect(
      countOf([toMove(0.01), toMove(0.02), toMove(-0.01), NO_CHANGE, undefined])
    ).toBe("2 up, 1 down");
    expect(countOf([NO_CHANGE, undefined])).toBeUndefined();
  });

  test("reads a stock out without saying anything twice or nothing at all", () => {
    const { snapshot } = stockOf("AAPL", "1D");
    expect(
      labelOf({ name: "Apple Inc.", symbol: "AAPL" }, toMove(0.1), snapshot)
    ).toBe("Apple Inc., AAPL, up 10.00%, $110.00");
    expect(
      labelOf({ name: "\u00A0", symbol: "AAPL" }, undefined, undefined)
    ).toBe("AAPL, loading");
  });
});
