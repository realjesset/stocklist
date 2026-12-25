import { useQueries, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { useLivePrice } from "@/lib/api/live-prices";
import type { LivePrice } from "@/lib/api/live-prices";
import {
  historyQuery,
  knownHistory,
  stocksBySymbolsQuery,
} from "@/lib/api/queries";
import type { Range, Snapshot, StockHistory } from "@/lib/api/queries";
import { BLANK } from "@/lib/stocks/figures";
import { usePrices } from "@/lib/stocks/prices";

import { useWarmRanges } from "./use-warm-ranges";

/* What the API is asked about stocks that are shown with a chart: a whole list, or one. */

/** How many stocks are in one request for bars, which are slow and large. */
export const BLOCK = 20;

/**
 * What is known of a stock. Every field stays the very same until it changes, so a memoised row
 * that takes them one by one is only drawn again for news about its own stock.
 */
export interface Holding {
  /** Its bars could not be fetched, which is not the same as having none. */
  failed: boolean;
  /** The bars as they were asked for. Undefined while they load, null when there are none. */
  history: StockHistory | null | undefined;
  /** Whether there is such a stock. Undefined until the API has said. */
  isKnown: boolean | undefined;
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

interface Request {
  isError: boolean;
  refetch: () => unknown;
}

const blocksOf = (symbols: readonly string[]) =>
  Array.from({ length: Math.ceil(symbols.length / BLOCK) }, (_, index) =>
    symbols.slice(index * BLOCK, (index + 1) * BLOCK)
  );

const NO_BLOCKS: readonly (readonly string[])[] = [];

/** The range that the page has the most bars of already, the latest of those that are equal. */
const standInFor = (block: readonly string[], ranges: readonly Range[]) => {
  let best: ReturnType<typeof knownHistory>;
  for (const range of ranges) {
    const known = knownHistory(block, range);
    if (known && known.stocks.length > (best?.stocks.length ?? 0)) {
      best = known;
    }
    if (best?.stocks.length === block.length) {
      break;
    }
  }
  return best;
};

/** The bars of the blocks that are needed. What has loaded stays when a block no longer is. */
const useBars = (
  symbols: readonly string[],
  asked: Range,
  needed: ReadonlySet<string>,
  isKept: boolean
) => {
  // The latest first. Each block falls back on the last one it has bars for.
  const [ranges, setRanges] = useState<readonly Range[]>([asked]);
  if (ranges[0] !== asked) {
    setRanges([asked, ...ranges.filter((range) => range !== asked)]);
  }
  const blocks = useMemo(() => blocksOf(symbols), [symbols]);
  // The same objects for as long as they ask for the same: what stands in is not looked up again
  // for every trade.
  const queries = useMemo(
    () =>
      blocks.map((block) => {
        const enabled = block.some((symbol) => needed.has(symbol));
        return {
          ...historyQuery(block, asked),
          enabled,
          ...(isKept ? {} : { refetchInterval: false as const }),
          // Until the range asked for is here, the charts stay on the one before it.
          placeholderData: enabled
            ? () => standInFor(block, ranges)
            : undefined,
        };
      }),
    [asked, blocks, isKept, needed, ranges]
  );
  const answers = useQueries({ queries });
  const isLoading = answers.some(
    ({ data, isPlaceholderData }, index) =>
      queries[index]?.enabled === true &&
      (data === undefined || isPlaceholderData)
  );
  useWarmRanges(
    useMemo(
      () =>
        isLoading || !isKept
          ? NO_BLOCKS
          : blocks.filter((block) =>
              block.some((symbol) => needed.has(symbol))
            ),
      [blocks, isKept, isLoading, needed]
    )
  );

  const bars = new Map<string, Pick<Holding, "failed" | "history" | "range">>();
  for (const [index, block] of blocks.entries()) {
    const answer = answers.at(index);
    const read = new Map(
      answer?.data?.stocks.map((stock) => [stock.symbol, stock])
    );
    // Whatever an answer leaves out has no bars. What stands in for one can leave out any.
    const settled =
      answer !== undefined &&
      (answer.isLoadingError ||
        (answer.data !== undefined && !answer.isPlaceholderData));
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

/**
 * Names and prices of all the symbols, in one request each, and the bars of the blocks that hold
 * a needed one.
 */
export const useStocks = ({
  isKept = true,
  needed,
  range: asked,
  symbols,
  trades,
}: {
  /** Whether they are kept up to date, and the bars of the other ranges loaded ahead. */
  isKept?: boolean;
  needed: ReadonlySet<string>;
  range: Range;
  symbols: readonly string[];
  trades: ReadonlyMap<string, LivePrice>;
}): { requests: readonly Request[]; stocks: readonly Holding[] } => {
  const names = useQuery(stocksBySymbolsQuery(symbols));
  const prices = usePrices(symbols, isKept);
  const { answers, bars } = useBars(symbols, asked, needed, isKept);
  const nameOf = useMemo(
    () => new Map(names.data?.stocks.map(({ name, symbol }) => [symbol, name])),
    [names.data]
  );
  // What stands in for the answer can lack a stock that there is.
  const isAnswered = names.data !== undefined && !names.isPlaceholderData;
  return {
    requests: [names, prices, ...answers],
    stocks: symbols.map((symbol) => ({
      failed: bars.get(symbol)?.failed === true,
      history: bars.get(symbol)?.history,
      isKnown: nameOf.has(symbol) || (isAnswered ? false : undefined),
      name: nameOf.get(symbol) ?? BLANK,
      range: bars.get(symbol)?.range ?? asked,
      snapshot: prices.prices.get(symbol),
      symbol,
      trade: trades.get(symbol),
    })),
  };
};

/** Whether some of it did not load or could not be brought up to date, and how to ask again. */
export const stateOf = (requests: readonly Request[]) => {
  const failed = requests.filter(({ isError }) => isError);
  return {
    incomplete: failed.length > 0,
    onRetry: () => {
      for (const { refetch } of failed) {
        void refetch();
      }
    },
  };
};

/**
 * One stock by itself, which may be any the API knows. Only the current one is kept up to date:
 * its neighbours just have to be there when they are swiped to.
 */
export const useStock = (symbol: string, range: Range, isCurrent: boolean) => {
  const symbols = useMemo(() => [symbol], [symbol]);
  const needed = useMemo(() => new Set(symbols), [symbols]);
  const trade = useLivePrice(symbol, isCurrent);
  const trades = useMemo(
    () => new Map(trade && [[symbol, trade]]),
    [symbol, trade]
  );
  const { requests, stocks } = useStocks({
    isKept: isCurrent,
    needed,
    range,
    symbols,
    trades,
  });
  return { ...stateOf(requests), stock: stocks.at(0) };
};
