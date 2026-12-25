import { expect, test } from "bun:test";

import { figuresOf } from "@/features/stock/figures";

import { SAMPLE_RANGES, holdingOf } from "./sample-holding";
import { EVERY } from "./samples";

const SPANS = { "1D": "day", "1M": "month", "1W": "week" } as const;

test("the app counts the change that a sample says it has", () => {
  for (const sample of EVERY.filter(({ price }) => price > 0)) {
    for (const range of SAMPLE_RANGES) {
      const { change } = figuresOf(holdingOf(sample, range));
      expect(change).toBeCloseTo(sample.changes[SPANS[range]], 6);
    }
  }
});

test("bars end at the price, in order, and never at less than nothing", () => {
  for (const sample of EVERY) {
    for (const range of SAMPLE_RANGES) {
      const bars = holdingOf(sample, range).history?.bars ?? [];
      expect(bars.at(-1)?.close).toBeCloseTo(sample.price, 6);
      for (const [index, { close, high, low, open, time }] of bars.entries()) {
        expect(low).toBeGreaterThanOrEqual(0);
        expect(low).toBeLessThanOrEqual(Math.min(open, close));
        expect(high).toBeGreaterThanOrEqual(Math.max(open, close));
        expect(time).toBeGreaterThan(bars[index - 1]?.time ?? 0);
      }
    }
  }
});
