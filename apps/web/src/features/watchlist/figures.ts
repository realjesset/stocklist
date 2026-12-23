import { useMemo } from "react";

import type { LivePrice } from "@/lib/api/live-prices";
import type { Bar, Range, Snapshot } from "@/lib/api/queries";
import { changeOf, toMove } from "@/lib/stocks/figures";
import type { Move } from "@/lib/stocks/figures";
import { useEver } from "@/lib/use-ever";

import type { Holding } from "./holdings";

/* What a stock's row and its large chart show, up to the last trade. */

const MINUTE_MS = 60_000;
const WEEK_MS = 7 * 24 * 60 * MINUTE_MS;

const newYorkDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York",
});
/** The trading day a moment belongs to, as YYYY-MM-DD. */
const dayOf = (time: number) => newYorkDate.format(time);

/** Whether a moment is within the bar that starts at `start`. */
const IS_WITHIN: Record<Range, (start: number, time: number) => boolean> = {
  "1D": (start, time) => time < start + 5 * MINUTE_MS,
  "1M": (start, time) => dayOf(start) === dayOf(time),
  "1W": (start, time) => time < start + 30 * MINUTE_MS,
  "1Y": (start, time) => time < start + WEEK_MS,
  "3M": (start, time) => dayOf(start) === dayOf(time),
  "5Y": (start, time) => dayOf(start).slice(0, 7) === dayOf(time).slice(0, 7),
};

type Asked = Pick<Holding, "bars" | "range" | "snapshot" | "symbol" | "trade">;

/** The snapshot with the last trade in it, when that is the newer of the two. */
export const withTrade = (
  symbol: string,
  snapshot: Snapshot | null | undefined,
  trade: LivePrice | undefined
): Snapshot | null | undefined => {
  if (!trade || snapshot === undefined) {
    return snapshot;
  }
  if (snapshot === null) {
    return { ...trade, previousClose: null, symbol };
  }
  // The first trade of a day needs another close to be compared to. That comes with the next
  // snapshot, within a minute.
  return trade.time > snapshot.time &&
    dayOf(trade.time) === dayOf(snapshot.time)
    ? { ...snapshot, ...trade }
    : snapshot;
};

/** Until today's first bars are there, the bars of a day are those of the session before. */
const isOfAnotherDay = (range: Range, last: Bar, { time }: Snapshot) =>
  range === "1D" && dayOf(last.time) !== dayOf(time);

/**
 * The bars end about 15 minutes before the price does. A price within the last bar goes into it;
 * a later one is a point of its own at the end, so that no finished bar is changed.
 */
const upToNow = (
  range: Range,
  bars: readonly Bar[] | null | undefined,
  snapshot: Snapshot | null | undefined
) => {
  const last = bars?.at(-1);
  if (
    !bars ||
    !last ||
    !snapshot ||
    snapshot.time < last.time ||
    isOfAnotherDay(range, last, snapshot)
  ) {
    return bars;
  }
  const { price, time } = snapshot;
  return IS_WITHIN[range](last.time, time)
    ? [
        ...bars.slice(0, -1),
        {
          ...last,
          close: price,
          high: Math.max(last.high, price),
          low: Math.min(last.low, price),
        },
      ]
    : [...bars, { close: price, high: price, low: price, open: price, time }];
};

export const NO_CHANGE: Move = { dir: "flat", text: "No change known" };

/** From the first of the bars to the last. */
const moveAlong = (bars: readonly Bar[] | null | undefined) => {
  const first = bars?.at(0);
  const last = bars?.at(-1);
  return first && last ? toMove(last.close / first.open - 1) : undefined;
};

const figuresOf = ({
  bars: read,
  range,
  snapshot: asked,
  symbol,
  trade,
}: Asked) => {
  const snapshot = withTrade(symbol, asked, trade);
  const bars = upToNow(range, read, snapshot);
  const last = bars?.at(-1);
  const along = moveAlong(bars) ?? (bars === undefined ? undefined : NO_CHANGE);
  if (range !== "1D") {
    return {
      bars,
      base: bars?.at(0)?.open ?? null,
      drawn: along,
      move: along,
      snapshot,
    };
  }
  // A day is measured from the close before it, as everywhere.
  const change = changeOf(snapshot);
  const known = change === null ? NO_CHANGE : toMove(change);
  const move = snapshot === undefined ? undefined : known;
  return last && snapshot && isOfAnotherDay(range, last, snapshot)
    ? { bars, base: null, drawn: along, move, snapshot }
    : {
        bars,
        base: snapshot?.previousClose ?? null,
        drawn: move,
        move,
        snapshot,
      };
};

export interface Figures {
  bars: readonly Bar[] | null | undefined;
  /** The price the change is counted from, when the chart has a place for it. */
  base: number | null;
  /** Which way the chart goes: the move, unless the chart is still of the day before. */
  drawn: Move | undefined;
  /** Over the range, up to the last trade. */
  move: Move | undefined;
  snapshot: Snapshot | null | undefined;
  /** The chart was waited for at some time: it comes in over what stood in for it. */
  waited: boolean;
  /** The chart is on its way. */
  waiting: boolean;
}

/** The same bars and moves until something about this stock changes. */
export const useFigures = ({
  bars,
  range,
  snapshot,
  symbol,
  trade,
}: Asked): Figures => {
  const figures = useMemo(
    () => figuresOf({ bars, range, snapshot, symbol, trade }),
    [bars, range, snapshot, symbol, trade]
  );
  const waiting =
    figures.bars !== null &&
    (figures.bars === undefined || figures.drawn === undefined);
  const waited = useEver(waiting);
  return { ...figures, waited, waiting };
};
