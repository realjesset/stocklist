import { useQuery } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import {
  categoriesQuery,
  historyQuery,
  snapshotsQuery,
  stocksBySymbolsQuery,
} from "@/lib/api/queries";
import type { Bar, Category, Range, Snapshot, Stock } from "@/lib/api/queries";
import { getWatchlist } from "@/lib/watchlist/store";

/*
 * The one place where getting started asks the API for something. The page gets it all from
 * `useCatalogue`; the skins get it from the page and never ask themselves.
 *
 * Picks can be in none of the categories: the lists change overnight. Their names and prices are
 * requests of their own, so that dropping such a pick leaves the large ones alone.
 */

/** By symbol: null for a stock without a price, and nothing for one still on its way. */
export type Prices = ReadonlyMap<string, Snapshot | null>;

/** What there is to pick from, as far as it has loaded. */
export interface Catalogue {
  /** Empty until `status` is "ready". */
  categories: readonly Category[];
  /** Some prices or names did not load. The rest can still be picked from. */
  incomplete: boolean;
  /** Asks again for whatever failed. */
  onRetry: () => void;
  prices: Prices;
  status: "failed" | "loading" | "ready";
  /** Every stock in the categories, and the picks that are in none of them. */
  stocks: ReadonlyMap<string, Stock>;
}

const NO_CATEGORIES: readonly Category[] = [];

const stocksIn = (categories: readonly Category[]) =>
  categories.flatMap(({ stocks }) => stocks ?? []);

const symbolsIn = (categories: readonly Category[]) => [
  ...new Set(stocksIn(categories).map(({ symbol }) => symbol)),
];

const without = (listed: readonly string[], picked: readonly string[]) =>
  picked.filter((symbol) => !listed.includes(symbol));

/** Starts the requests before the page is there. It reads the same entries, and shows failures. */
export const warmCatalogue = async (queryClient: QueryClient) => {
  try {
    const listed = symbolsIn(await queryClient.query(categoriesQuery));
    const others = without(listed, getWatchlist().symbols);
    await Promise.all([
      queryClient.query(snapshotsQuery(listed)),
      ...(others.length > 0
        ? [
            queryClient.query(stocksBySymbolsQuery(others)),
            queryClient.query(snapshotsQuery(others)),
          ]
        : []),
    ]);
  } catch {
    // Left to the page.
  }
};

/** The prices of the symbols, in the same map until one of them changes. */
const usePrices = (symbols: readonly string[]) => {
  const { data, isLoadingError, isPlaceholderData, refetch } = useQuery(
    snapshotsQuery(symbols)
  );
  // Whatever an answer for these symbols leaves out has no price.
  const settled = isLoadingError || (data !== undefined && !isPlaceholderData);
  const prices = useMemo(() => {
    const known = new Map(data?.map((snapshot) => [snapshot.symbol, snapshot]));
    // By what is asked for: an answer that was kept from before can hold other symbols too.
    return new Map(
      symbols.flatMap((symbol): [string, Snapshot | null][] => {
        const snapshot = known.get(symbol);
        return snapshot || settled ? [[symbol, snapshot ?? null]] : [];
      })
    );
  }, [data, settled, symbols]);
  return { isLoadingError, prices, refetch };
};

/**
 * A bar for each trading day by symbol, oldest first. A symbol without any is left out. Null
 * while they load, and "failed" when they did not: that is not the same as there being none.
 */
export type Histories = ReadonlyMap<string, readonly Bar[]> | "failed" | null;

/** The longest range a chart can show. The shorter ones are the end of it. */
const CHARTED: Range = "3M";

/** What the charts are drawn from, and what asks for it again when it did not load. */
export const useHistories = (symbols: readonly string[]) => {
  const { data, isLoadingError, refetch } = useQuery(
    historyQuery(symbols, CHARTED)
  );
  const histories = useMemo((): Histories => {
    if (data) {
      return new Map(data.stocks.map(({ bars, symbol }) => [symbol, bars]));
    }
    return isLoadingError ? "failed" : null;
  }, [data, isLoadingError]);
  return { histories, refetch };
};

export const useCatalogue = (picked: readonly string[]): Catalogue => {
  const lists = useQuery(categoriesQuery);
  const categories = lists.data ?? NO_CATEGORIES;
  const listed = useMemo(() => symbolsIn(categories), [categories]);
  // Before the lists are there, every pick would seem to be in none.
  const joined = lists.data ? without(listed, picked).join(",") : "";
  // By its content, so that it is the same array however often something else is picked.
  const unlisted = useMemo(
    () => (joined === "" ? [] : joined.split(",")),
    [joined]
  );
  const names = useQuery(stocksBySymbolsQuery(unlisted));
  const listedPrices = usePrices(listed);
  const otherPrices = usePrices(unlisted);

  const stocks = useMemo(
    () =>
      new Map(
        [...(names.data?.stocks ?? []), ...stocksIn(categories)].map(
          (stock) => [stock.symbol, stock]
        )
      ),
    [categories, names.data]
  );
  const prices = useMemo(
    () => new Map([...listedPrices.prices, ...otherPrices.prices]),
    [listedPrices.prices, otherPrices.prices]
  );

  const parts = [names, listedPrices, otherPrices];
  // Failed, with nothing from before to show instead.
  const failed = [lists, ...parts].filter(
    ({ isLoadingError }) => isLoadingError
  );
  const unready = lists.isPending ? "loading" : "failed";
  return {
    categories,
    incomplete: parts.some(({ isLoadingError }) => isLoadingError),
    onRetry: () => {
      for (const { refetch } of failed) {
        void refetch();
      }
    },
    prices,
    status: lists.data ? "ready" : unready,
    stocks,
  };
};
