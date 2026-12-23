import { keepEachInMemory } from "../../lib/keep-each-in-memory";
import type { Bar, Range, StockHistory } from "../contract";
import {
  consolidatedUntil,
  daysAgo,
  get,
  MINUTE_MS,
  readBars,
  TRADING_URL,
} from "./rest";
import * as schema from "./schema";

/** Ranges of whole days or longer: how many days back, and how long each bar is. */
const LONG_RANGES = {
  "1M": { days: 31, timeframe: "1Day" },
  "3M": { days: 92, timeframe: "1Day" },
  "1Y": { days: 366, timeframe: "1Week" },
  "5Y": { days: 5 * 366, timeframe: "1Month" },
} satisfies Partial<Record<Range, { days: number; timeframe: string }>>;

/** Ranges within the trading day: how many sessions, and how many minutes each bar is. */
const SESSION_RANGES = {
  "1D": { minutes: 5, sessions: 1 },
  "1W": { minutes: 30, sessions: 5 },
} satisfies Partial<Record<Range, { minutes: number; sessions: number }>>;

// Enough for five sessions over the longest holidays.
const CALENDAR_LOOKBACK_DAYS = 14;

const newYorkOffset = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  timeZoneName: "longOffset",
});

/** A time in New York as epoch ms. The clocks change at night, so any hour of the day will do. */
const inNewYork = (date: string, time: string) => {
  const zone = newYorkOffset
    .formatToParts(new Date(`${date}T12:00:00Z`))
    .find(({ type }) => type === "timeZoneName");
  return Date.parse(
    `${date}T${time}:00${zone?.value.replace("GMT", "") ?? ""}`
  );
};

interface Session {
  close: number;
  open: number;
}

/**
 * Regular trading hours up to a day, oldest first. They tell holidays and half days from other
 * days. Each day has its own, so that the first request of a day waits for one with that day in it.
 */
const readCalendar = keepEachInMemory<readonly Session[]>(
  async ([today = daysAgo(0)]) => {
    const days = await get(schema.calendar, TRADING_URL, "/v2/calendar", {
      start: daysAgo(CALENDAR_LOOKBACK_DAYS),
      end: today,
    });
    return new Map([
      [
        today,
        days.map(({ close, date, open }) => ({
          close: inNewYork(date, close),
          open: inNewYork(date, open),
        })),
      ],
    ]);
  },
  { freshMs: 12 * 60 * MINUTE_MS, most: 1 }
);

const readSessions = async (
  symbols: readonly string[],
  range: keyof typeof SESSION_RANGES
) => {
  const { minutes, sessions: count } = SESSION_RANGES[range];
  const until = consolidatedUntil();
  const today = daysAgo(0);
  const calendars = await readCalendar([today]);
  // A session counts from its first whole bar on: before that, many stocks have none in it.
  const sessions = (calendars.get(today) ?? [])
    .filter(({ open }) => open + minutes * MINUTE_MS <= until)
    .slice(-count);
  const [first] = sessions;
  const last = sessions.at(-1);
  if (!first || !last) {
    return {};
  }
  const bars = await readBars(symbols, {
    end: Math.min(until, last.close),
    start: new Date(first.open).toISOString(),
    timeframe: `${minutes}Min`,
  });
  // What was traded before the open and after the close comes with it.
  return Object.fromEntries(
    Object.entries(bars).map(([symbol, all]) => [
      symbol,
      all.filter((bar) => {
        const time = Date.parse(bar.t);
        return sessions.some(({ close, open }) => time >= open && time < close);
      }),
    ])
  );
};

const isWithinSessions = (range: Range): range is keyof typeof SESSION_RANGES =>
  range in SESSION_RANGES;

const readHistory = async (symbols: readonly string[], range: Range) => {
  const read = isWithinSessions(range)
    ? await readSessions(symbols, range)
    : await readBars(symbols, {
        end: consolidatedUntil(),
        start: daysAgo(LONG_RANGES[range].days),
        timeframe: LONG_RANGES[range].timeframe,
      });
  return new Map(
    Object.entries(read)
      .filter(([, bars]) => bars.length > 0)
      .map(([symbol, bars]): [string, Bar[]] => [
        symbol,
        bars.map(({ c, h, l, o, t }) => ({
          time: Date.parse(t),
          open: o,
          high: h,
          low: l,
          close: c,
        })),
      ])
  );
};

/** More than every stock on offer, and a limit to what requests for any others can take up. */
const MOST_KEPT = 500;

const keepRange = (range: Range, freshMinutes: number) =>
  keepEachInMemory(async (symbols) => await readHistory(symbols, range), {
    freshMs: freshMinutes * MINUTE_MS,
    most: MOST_KEPT,
  });

/** Bars take Alpaca seconds, and new ones come only so often: how many minutes each range is kept. */
const readKept: Record<Range, ReturnType<typeof keepRange>> = {
  "1D": keepRange("1D", 1),
  "1W": keepRange("1W", 5),
  "1M": keepRange("1M", 5),
  "3M": keepRange("3M", 5),
  "1Y": keepRange("1Y", 5),
  "5Y": keepRange("5Y", 5),
};

export const getHistory = async (
  symbols: readonly string[],
  range: Range
): Promise<StockHistory[]> => {
  const read = await readKept[range](symbols);
  return symbols.flatMap((symbol) => {
    const bars = read.get(symbol);
    return bars === undefined ? [] : [{ symbol, bars }];
  });
};
