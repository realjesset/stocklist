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
import type { Range, Snapshot, StockHistory } from "@/lib/api/queries";
import { BLANK, changeOf, meanOf, toMove } from "@/lib/stocks/figures";
import type { Move } from "@/lib/stocks/figures";
import { usePrices } from "@/lib/stocks/prices";
import { useRowsInView } from "@/lib/use-rows-in-view";
import { getWatchlist } from "@/lib/watchlist/store";

import { withTrade } from "./figures";

/*
 * The one place where the watchlist asks the API for something. The page gets it all from
 * `useHoldings`; what draws it never asks itself.
 *
 * A watchlist can be long, so what is asked for goes by what can be seen:
 * - names and prices: for every stock, in one request each. The average needs all prices.
 * - bars, which are slow and large: `BLOCK` stocks at a time, once one of them comes near. A
 *   picture of all stocks at once (`whole`) counts every change from them, and asks for them all.
 * - live prices: for the rows in the window and the stock on the large chart, and no others.
 */

/** How many stocks are in one request for bars. */
const BLOCK = 20;

/**
 * What is known of a stock. Every field stays the very same until it changes, so a memoised row
 * that takes them one by one is only drawn again for news about its own stock.
 */
export interface Holding {
  /** Its bars could not be fetched, which is not the same as having none. */
  failed: boolean;
  /** The bars as they were asked for. Undefined while they load, null when there are none. */
  history: StockHistory | null | undefined;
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
  /** Some of it did not load, or could not be brought up to date. */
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

/** The bars of the blocks that are needed. What has loaded stays when a block no longer is. */
const useBars = (
  symbols: readonly string[],
  asked: Range,
  needed: ReadonlySet<string>
) => {
  const queryClient = useQueryClient();
  // The latest first. Each block falls back on the last one it has bars for.
  const [ranges, setRanges] = useState<readonly Range[]>([asked]);
  if (ranges[0] !== asked) {
    setRanges([asked, ...ranges.filter((range) => range !== asked)]);
  }
  const blocks = useMemo(() => blocksOf(symbols), [symbols]);
  const answers = useQueries({
    queries: blocks.map((block) => ({
      ...historyQuery(block, asked),
      enabled: block.some((symbol) => needed.has(symbol)),
      // Until the range asked for is here, the charts stay on the one before it.
      placeholderData: () =>
        ranges
          .map((range) =>
            queryClient.getQueryData(historyQuery(block, range).queryKey)
          )
          .find((history) => history !== undefined),
    })),
  });

  const bars = new Map<string, Pick<Holding, "failed" | "history" | "range">>();
  for (const [index, block] of blocks.entries()) {
    const answer = answers.at(index);
    const read = new Map(
      answer?.data?.stocks.map((stock) => [stock.symbol, stock])
    );
    // Whatever an answer leaves out has no bars.
    const settled =
      answer !== undefined &&
      (answer.data !== undefined || answer.isLoadingError);
    for (const symbol of block) {
      bars.set(symbol, {
        failed: answer?.isLoadingError === true,
        history: read.get(symbol) ?? (settled ? null : undefined),
        range: answer?.data?.range ?? asked,
      });
    }
  }
  return { answers, bars };
};

export const useHoldings = ({
  chosen,
  covered,
  range: asked,
  symbols,
  whole,
}: {
  /** The one on the large chart, when there is one. */
  chosen: string | undefined;
  /** How many pixels at the top of the window hide the rows under them. */
  covered: number;
  range: Range;
  /** In the order of the list. */
  symbols: readonly string[];
  /** Every stock is in the picture at once, on the window or not, and so are its bars. */
  whole: boolean;
}): Holdings => {
  const rows = useRowsInView(symbols.slice(0, BLOCK), covered);
  const near = useMemo(() => new Set(rows.near), [rows.near]);
  // A day is counted from the prices alone: only the charts that may be opened need its bars.
  const all = whole && asked !== "1D";
  const needed = useMemo(() => {
    if (all) {
      return new Set(symbols);
    }
    return chosen === undefined ? near : new Set([...near, chosen]);
  }, [all, chosen, near, symbols]);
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
    failed: bars.get(symbol)?.failed === true,
    history: bars.get(symbol)?.history,
    name: nameOf.get(symbol) ?? BLANK,
    range: bars.get(symbol)?.range ?? asked,
    snapshot: prices.prices.get(symbol),
    symbol,
    trade: trades.get(symbol),
  }));

  const mean = meanOf(
    stocks.flatMap(
      ({ snapshot, symbol, trade }) =>
        changeOf(withTrade(symbol, snapshot, trade)) ?? []
    )
  );
  // Those that only could not be brought up to date too: what they show is getting old.
  const failed = [names, prices, ...answers].filter(({ isError }) => isError);
  return {
    incomplete: failed.length > 0,
    near,
    observe: rows.observe,
    onRetry: () => {
      for (const { refetch } of failed) {
        void refetch();
      }
    },
    overall: mean === undefined ? undefined : toMove(mean),
    stocks,
  };
};
