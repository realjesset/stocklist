import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { useLivePrices } from "@/lib/api/live-prices";
import type { LivePrice } from "@/lib/api/live-prices";
import {
  historyQuery,
  snapshotsQuery,
  stocksBySymbolsQuery,
} from "@/lib/api/queries";
import type { Bar, Range, Snapshot } from "@/lib/api/queries";
import { BLANK, changeOf, toMove } from "@/lib/stocks/figures";
import type { Move } from "@/lib/stocks/figures";
import { usePrices } from "@/lib/stocks/prices";
import { useRowsInView } from "@/lib/use-rows-in-view";
import { getWatchlist } from "@/lib/watchlist/store";

/*
 * The one place where the watchlist asks the API for something. The page gets it all from
 * `useHoldings`; what draws it never asks itself.
 *
 * A watchlist can be long, so what is asked for goes by what can be seen:
 * - names and prices: for every stock, in one request each. The average needs all prices.
 * - bars, which are slow and large: `BLOCK` stocks at a time, once one of them comes near.
 * - live prices: for the rows in the window and the stock on the large chart, and no others.
 */

/** How many stocks are in one request for bars. */
const BLOCK = 20;

/**
 * What is known of a stock. Every field stays the very same until it changes, so a memoised row
 * that takes them one by one is only drawn again for news about its own stock.
 */
export interface Holding {
  /** As they were asked for, oldest first. Undefined while they load, null when there are none. */
  bars: readonly Bar[] | null | undefined;
  /** Blank until it has loaded. */
  name: string;
  /** What the bars cover: the range before the one asked for, for as long as that one loads. */
  range: Range;
  /** Undefined while it loads, and null without a price. */
  snapshot: Snapshot | null | undefined;
  symbol: string;
  /** The last one heard of, if any. */
  trade: LivePrice | undefined;
}

export interface Holdings {
  /** Some of it did not load. */
  incomplete: boolean;
  /** The symbols that are in the window or not far from it. */
  near: ReadonlySet<string>;
  /** The `ref` of every row, which needs its symbol in `data-row` too. */
  observe: ReturnType<typeof useRowsInView>["observe"];
  /** Asks again for whatever failed. */
  onRetry: () => void;
  /** Over the last trading day. The plain mean: no stock weighs more than another. */
  overall: Move | undefined;
  /** By symbol, from A to Z. */
  stocks: readonly Holding[];
}

/** From A to Z: the order of the list, and of the blocks its bars are asked for in. */
export const inOrder = (symbols: readonly string[]) => symbols.toSorted();

const blocksOf = (symbols: readonly string[]) =>
  Array.from({ length: Math.ceil(symbols.length / BLOCK) }, (_, index) =>
    symbols.slice(index * BLOCK, (index + 1) * BLOCK)
  );

/** Starts the requests before the page is there. It reads the same entries, and shows failures. */
export const warmHoldings = async (queryClient: QueryClient, range: Range) => {
  const symbols = inOrder(getWatchlist().symbols);
  if (symbols.length === 0) {
    return;
  }
  await Promise.allSettled([
    queryClient.query(stocksBySymbolsQuery(symbols)),
    queryClient.query(snapshotsQuery(symbols)),
    queryClient.query(historyQuery(symbols.slice(0, BLOCK), range)),
  ]);
};

/** The snapshot with the last trade in it, when that is the newer of the two. */
const withTrade = (
  snapshot: Snapshot | null | undefined,
  trade: LivePrice | undefined
) =>
  snapshot && trade && trade.time > snapshot.time
    ? { ...snapshot, price: trade.price, time: trade.time }
    : snapshot;

/** The bars end minutes before the price does: the last one is drawn up to it. */
const upToNow = (
  bars: readonly Bar[] | null | undefined,
  snapshot: Snapshot | null | undefined
) => {
  const last = bars?.at(-1);
  if (!bars || !last || !snapshot || snapshot.time < last.time) {
    return bars;
  }
  const { price } = snapshot;
  return [
    ...bars.slice(0, -1),
    {
      ...last,
      close: price,
      high: Math.max(last.high, price),
      low: Math.min(last.low, price),
    },
  ];
};

/** As a fraction. A day is measured from the close before it, as everywhere; the rest from its start. */
const changeOver = (
  range: Range,
  bars: readonly Bar[] | null | undefined,
  snapshot: Snapshot | null | undefined
) => {
  if (range === "1D") {
    return changeOf(snapshot);
  }
  const first = bars?.at(0);
  const last = bars?.at(-1);
  return first && last ? last.close / first.open - 1 : null;
};

const moveOver = (
  range: Range,
  bars: readonly Bar[] | null | undefined,
  snapshot: Snapshot | null | undefined
): Move | undefined => {
  const change = changeOver(range, bars, snapshot);
  if (change !== null) {
    return toMove(change);
  }
  const waitsFor = range === "1D" ? snapshot : bars;
  return waitsFor === undefined
    ? undefined
    : { dir: "flat", text: "No change known" };
};

/** A holding ready to draw: everything up to the last trade. */
export const figuresOf = ({
  bars: read,
  range,
  snapshot: asked,
  trade,
}: Pick<Holding, "bars" | "range" | "snapshot" | "trade">) => {
  const snapshot = withTrade(asked, trade);
  const bars = upToNow(read, snapshot);
  return { bars, move: moveOver(range, bars, snapshot), snapshot };
};

const meanOf = (changes: readonly number[]) =>
  changes.length === 0
    ? undefined
    : toMove(
        changes.reduce((total, change) => total + change, 0) / changes.length
      );

/** The bars of the blocks that are needed. What has loaded stays when a block no longer is. */
const useBars = (
  symbols: readonly string[],
  asked: Range,
  needed: ReadonlySet<string>
) => {
  const queryClient = useQueryClient();
  const [ranges, setRanges] = useState({ asked, before: asked });
  if (ranges.asked !== asked) {
    setRanges({ asked, before: ranges.asked });
  }
  const blocks = useMemo(() => blocksOf(symbols), [symbols]);
  const answers = useQueries({
    queries: blocks.map((block) => ({
      ...historyQuery(block, asked),
      enabled: block.some((symbol) => needed.has(symbol)),
      // Until the range asked for is here, the charts stay on the one before it.
      placeholderData: () =>
        queryClient.getQueryData(historyQuery(block, ranges.before).queryKey),
    })),
  });

  const bars = new Map<string, Pick<Holding, "bars" | "range">>();
  for (const [index, block] of blocks.entries()) {
    const answer = answers.at(index);
    const read = new Map(
      answer?.data?.stocks.map((stock) => [stock.symbol, stock.bars])
    );
    // Whatever an answer leaves out has no bars.
    const settled =
      answer !== undefined &&
      (answer.data !== undefined || answer.isLoadingError);
    for (const symbol of block) {
      bars.set(symbol, {
        bars: read.get(symbol) ?? (settled ? null : undefined),
        range: answer?.data?.range ?? asked,
      });
    }
  }
  return { answers, bars };
};

/** `symbols` in order, and the one on the large chart when there is one. */
export const useHoldings = (
  symbols: readonly string[],
  asked: Range,
  chosen: string | undefined
): Holdings => {
  const rows = useRowsInView(symbols.slice(0, BLOCK));
  const near = useMemo(() => new Set(rows.near), [rows.near]);
  const needed = useMemo(
    () => (chosen === undefined ? near : new Set([...near, chosen])),
    [chosen, near]
  );
  // The large chart first, then the rows from top to bottom.
  const followed = useMemo(() => {
    const visible = new Set(rows.visible);
    return [
      ...(chosen === undefined ? [] : [chosen]),
      ...symbols.filter((symbol) => symbol !== chosen && visible.has(symbol)),
    ];
  }, [chosen, rows.visible, symbols]);

  const names = useQuery(stocksBySymbolsQuery(symbols));
  const prices = usePrices(symbols);
  const trades = useLivePrices(followed);
  const { answers, bars } = useBars(symbols, asked, needed);

  const nameOf = useMemo(
    () => new Map(names.data?.stocks.map(({ name, symbol }) => [symbol, name])),
    [names.data]
  );
  const stocks = symbols.map((symbol): Holding => ({
    bars: bars.get(symbol)?.bars,
    name: nameOf.get(symbol) ?? BLANK,
    range: bars.get(symbol)?.range ?? asked,
    snapshot: prices.prices.get(symbol),
    symbol,
    trade: trades.get(symbol),
  }));

  const failed = [names, prices, ...answers].filter(
    ({ isLoadingError }) => isLoadingError
  );
  return {
    incomplete: failed.length > 0,
    near,
    observe: rows.observe,
    onRetry: () => {
      for (const { refetch } of failed) {
        void refetch();
      }
    },
    overall: meanOf(
      stocks.flatMap(
        ({ snapshot, trade }) => changeOf(withTrade(snapshot, trade)) ?? []
      )
    ),
    stocks,
  };
};
