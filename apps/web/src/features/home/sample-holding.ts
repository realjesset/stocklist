import type { Holding } from "@/features/stock/stocks";
import type { Bar, Range } from "@/lib/api/queries";
import { toMove } from "@/lib/stocks/figures";

import { pathOf } from "./samples";
import type { Sample, Span } from "./samples";

/*
 * A sample as the app holds a real stock, so that its own rows and charts can draw it. The phone
 * always says 9:41, and its last trading day is always this one.
 */

/** The ranges that samples have, and the change that each shows. */
const SPAN_OF = {
  "1D": "day",
  "1M": "month",
  "1W": "week",
} as const satisfies Partial<Record<Range, Span>>;
export type SampleRange = keyof typeof SPAN_OF;
export const SAMPLE_RANGES: readonly SampleRange[] = ["1D", "1W", "1M"];

const changeOf = ({ changes }: Sample, range: SampleRange) =>
  changes[SPAN_OF[range]];
/** As the sample says it. One that is free goes up as well, and no price would show that. */
export const moveOf = (sample: Sample, range: SampleRange) =>
  toMove(changeOf(sample, range));

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** A Friday in winter, at half past nine in New York. */
const OPENING = Date.UTC(2026, 11, 18, 14, 30);

/** The last trading days, the oldest first. */
const lastDays = (count: number) =>
  Array.from({ length: count }, (_, back) => {
    const weekends = Math.floor(back / 5) * 2;
    return OPENING - (back + weekends) * DAY;
  }).toReversed();

/** When each bar begins. */
const TIMES: Record<SampleRange, readonly number[]> = {
  "1D": Array.from({ length: 39 }, (_, index) => OPENING + index * 10 * MINUTE),
  "1M": lastDays(22),
  "1W": lastDays(5).flatMap((opening) =>
    Array.from({ length: 7 }, (_, index) => opening + index * HOUR)
  ),
};
const CLOSING = OPENING + 6.5 * HOUR;

/** On its way a price falls to no less than this share of where it began or ends. */
const FLOOR = 0.5;

/**
 * What makes a line of prices look like one, from -1 to 1. It is the same every time, and another
 * for each stock.
 */
const jitter = (symbol: string, at: number) => {
  let seed = at + 1;
  for (const letter of symbol) {
    seed = seed * 31 + (letter.codePointAt(0) ?? 0);
  }
  const noise = Math.sin(seed) * 43_758.5453;
  return (noise - Math.floor(noise)) * 2 - 1;
};
/** How far that goes, as a share of the whole change, or of this one if it is more. */
const JITTER = 0.14;
const CALM = 0.004;

const barsOf = (sample: Sample, range: SampleRange): Bar[] => {
  const { price, symbol } = sample;
  const change = changeOf(sample, range);
  const times = TIMES[range];
  const began = price / (1 + change);
  // Without it, some of the jokes would cost less than nothing.
  const least = Math.min(began, price) * FLOOR;
  const rough = JITTER * Math.max(Math.abs(change), CALM);
  const path = pathOf(symbol, change, times.length + 1).map((part, at) => {
    const isEnd = at === 0 || at === times.length;
    const off = isEnd ? 0 : rough * jitter(symbol, at);
    return Math.max(least, began * (1 + part + off));
  });
  const reach = (Math.max(...path) - Math.min(...path)) * 0.05;
  return times.map((time, index) => {
    const open = path[index] ?? price;
    const close = path[index + 1] ?? price;
    return {
      close,
      high: Math.max(open, close) + reach * (1 + Math.sin(index * 2.3)),
      low: Math.max(
        Math.min(open, close) - reach * (1 + Math.cos(index * 1.7)),
        least / 2
      ),
      open,
      time,
    };
  });
};

const make = (sample: Sample, range: SampleRange): Holding => ({
  failed: false,
  history: {
    bars: barsOf(sample, range),
    symbol: sample.symbol,
    until: CLOSING,
  },
  isKnown: true,
  name: sample.name,
  range,
  snapshot: {
    previousClose: sample.price / (1 + sample.changes.day),
    price: sample.price,
    symbol: sample.symbol,
    time: CLOSING,
  },
  symbol: sample.symbol,
  trade: undefined,
});

const made = new Map<string, Holding>();

/** The very same one every time: charts are only drawn again for another range. */
export const holdingOf = (sample: Sample, range: SampleRange) => {
  const key = `${sample.symbol} ${range}`;
  const holding = made.get(key) ?? make(sample, range);
  made.set(key, holding);
  return holding;
};
