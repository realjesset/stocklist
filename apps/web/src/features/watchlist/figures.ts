import { useMemo } from "react";

import type { LivePrice } from "@/lib/api/live-prices";
import type { Bar, Range, Snapshot, StockHistory } from "@/lib/api/queries";
import { changeOf, toMove } from "@/lib/stocks/figures";
import type { Move } from "@/lib/stocks/figures";
import { useEver } from "@/lib/use-ever";

import type { Holding } from "./holdings";

/* What a stock's row and its large chart show, up to the last trade. */

const newYorkDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York",
});
/** The trading day a moment belongs to, as YYYY-MM-DD. */
const dayOf = (time: number) => newYorkDate.format(time);

/** A bar, or the last trade at the end of them. */
export interface Point extends Bar {
  isLastTrade?: boolean;
}

type Asked = Pick<
  Holding,
  "history" | "range" | "snapshot" | "symbol" | "trade"
>;

/** The snapshot with the last trade in it, when that is the newer of the two. */
export const withTrade = (
  symbol: string,
  snapshot: Snapshot | null | undefined,
  trade: LivePrice | undefined
): Snapshot | null | undefined => {
  if (!trade || (snapshot && trade.time <= snapshot.time)) {
    return snapshot;
  }
  // Without a snapshot of the same day, the close to compare it to is not known. That comes with
  // the next one, within a minute.
  return snapshot && dayOf(trade.time) === dayOf(snapshot.time)
    ? { ...snapshot, ...trade }
    : { ...trade, previousClose: null, symbol };
};

/** Until today's first bars are there, the bars of a day are those of the session before. */
const isOfAnotherDay = (range: Range, last: Bar, { time }: Snapshot) =>
  range === "1D" && dayOf(last.time) !== dayOf(time);

/**
 * The bars end about 15 minutes before the price does. A trade that is not in them yet is a point
 * of its own at the end: the bars stay as they are.
 */
const upToNow = (
  range: Range,
  history: StockHistory | null | undefined,
  snapshot: Snapshot | null | undefined
): readonly Point[] | null | undefined => {
  if (!history) {
    return history;
  }
  const { bars, until } = history;
  const last = bars.at(-1);
  if (
    !last ||
    !snapshot ||
    snapshot.time <= until ||
    isOfAnotherDay(range, last, snapshot)
  ) {
    return bars;
  }
  const { price, time } = snapshot;
  return [
    ...bars,
    {
      close: price,
      high: price,
      isLastTrade: true,
      low: price,
      open: price,
      time,
    },
  ];
};

export const NO_CHANGE: Move = { dir: "flat", text: "No change known" };

/** From the first of the bars to the last. */
const changeAlong = (bars: readonly Bar[] | null) => {
  const first = bars?.at(0);
  const last = bars?.at(-1);
  return first && last ? last.close / first.open - 1 : null;
};

const moveOver = (change: number | null) =>
  change === null ? NO_CHANGE : toMove(change);

export const figuresOf = ({
  history,
  range,
  snapshot: asked,
  symbol,
  trade,
}: Asked) => {
  const snapshot = withTrade(symbol, asked, trade);
  const bars = upToNow(range, history, snapshot);
  const last = bars?.at(-1);
  const changed = bars === undefined ? undefined : changeAlong(bars);
  const along = changed === undefined ? undefined : moveOver(changed);
  if (range !== "1D") {
    return {
      bars,
      base: bars?.at(0)?.open ?? null,
      change: changed,
      drawn: along,
      move: along,
      snapshot,
    };
  }
  // A day is measured from the close before it, as everywhere.
  const change = asked === undefined ? undefined : changeOf(snapshot);
  const move = change === undefined ? undefined : moveOver(change);
  return last && snapshot && isOfAnotherDay(range, last, snapshot)
    ? { bars, base: null, change, drawn: along, move, snapshot }
    : {
        bars,
        base: snapshot?.previousClose ?? null,
        change,
        drawn: move,
        move,
        snapshot,
      };
};

export interface Figures {
  bars: readonly Point[] | null | undefined;
  /** The price the change is counted from, when the chart has a place for it. */
  base: number | null;
  /** The move as a fraction: null when it is not known, undefined while it loads. */
  change: number | null | undefined;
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
  history,
  range,
  snapshot,
  symbol,
  trade,
}: Asked): Figures => {
  const figures = useMemo(
    () => figuresOf({ history, range, snapshot, symbol, trade }),
    [history, range, snapshot, symbol, trade]
  );
  const waiting =
    figures.bars !== null &&
    (figures.bars === undefined || figures.drawn === undefined);
  const waited = useEver(waiting);
  return { ...figures, waited, waiting };
};
