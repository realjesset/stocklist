import type { QueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { withTrade } from "@/features/stock/figures";
import { BLOCK, stateOf, useStocks } from "@/features/stock/stocks";
import type { Holding } from "@/features/stock/stocks";
import { useLivePrices } from "@/lib/api/live-prices";
import {
  historyQuery,
  snapshotsQuery,
  stocksBySymbolsQuery,
} from "@/lib/api/queries";
import type { Range } from "@/lib/api/queries";
import { changeOf, meanOf, toMove } from "@/lib/stocks/figures";
import type { Move } from "@/lib/stocks/figures";
import { useRowsInView } from "@/lib/use-rows-in-view";
import { getWatchlist } from "@/lib/watchlist/store";

/*
 * The one place where the watchlist asks the API for something. The page gets it all from
 * `useHoldings`; what draws it never asks itself.
 *
 * A watchlist can be long, so what is asked for goes by what can be seen:
 * - names and prices: for every stock, in one request each. The average needs all prices.
 * - bars: a block of stocks at a time, once one of them comes near. A picture of all stocks at
 *   once (`whole`) counts every change from them, and asks for them all.
 * - live prices: for the rows in the window and the stock on the large chart, and no others.
 *
 * The stock on the large chart does not have to be on the watchlist: the search and a shared
 * link lead to any.
 */

export interface Holdings {
  /** The stock on the large chart, whether it is on the watchlist or not. */
  detail: Holding | undefined;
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

const NO_SYMBOLS: readonly string[] = [];

export const useHoldings = ({
  chosen,
  covered,
  paused,
  range,
  symbols,
  whole,
}: {
  /** The one on the large chart, when there is one. It may be any stock. */
  chosen: string | undefined;
  /** How many pixels at the top of the window hide the rows under them. */
  covered: number;
  /** Something else is over the list: the live prices go to that. */
  paused: boolean;
  range: Range;
  /** In the order of the list. */
  symbols: readonly string[];
  /** Every stock is in the picture at once, on the window or not, and so are its bars. */
  whole: boolean;
}): Holdings => {
  const rows = useRowsInView(symbols.slice(0, BLOCK), covered);
  const near = useMemo(() => new Set(rows.near), [rows.near]);
  // A day is counted from the prices alone: only the charts that may be opened need its bars.
  const all = whole && range !== "1D";
  const needed = useMemo(() => {
    const some = all ? symbols : near;
    return chosen === undefined ? new Set(some) : new Set([...some, chosen]);
  }, [all, chosen, near, symbols]);
  const guests = useMemo(
    () =>
      chosen === undefined || symbols.includes(chosen) ? NO_SYMBOLS : [chosen],
    [chosen, symbols]
  );
  // The large chart first, then the rows from top to bottom.
  const followed = useMemo(() => {
    if (paused) {
      return NO_SYMBOLS;
    }
    const visible = new Set(rows.visible);
    return [
      ...(chosen === undefined ? [] : [chosen]),
      ...symbols.filter((symbol) => symbol !== chosen && visible.has(symbol)),
    ];
  }, [chosen, paused, rows.visible, symbols]);

  const trades = useLivePrices(followed);
  const listed = useStocks({ needed, range, symbols, trades });
  const visiting = useStocks({ needed, range, symbols: guests, trades });

  const mean = meanOf(
    listed.stocks.flatMap(
      ({ snapshot, symbol, trade }) =>
        changeOf(withTrade(symbol, snapshot, trade)) ?? []
    )
  );

  return {
    // Those that only could not be brought up to date too: what they show is getting old.
    ...stateOf([...listed.requests, ...visiting.requests]),
    detail: [...visiting.stocks, ...listed.stocks].find(
      ({ symbol }) => symbol === chosen
    ),
    near,
    observe: rows.observe,
    overall: mean === undefined ? undefined : toMove(mean),
    stocks: listed.stocks,
  };
};
