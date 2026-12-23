import { useQuery } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import {
  categoriesQuery,
  snapshotsQuery,
  stocksQuery,
} from "@/lib/api/queries";
import type { Category, Prices, Stock } from "@/lib/api/queries";
import { getWatchlist } from "@/lib/watchlist/store";

/*
 * The one place where getting started asks the API for something. The page gets it all from
 * `useCatalogue`; the skins get it from the page and never ask themselves.
 */

/** What there is to pick from, as far as it has loaded. */
export interface Catalogue {
  /** Empty until `status` is "ready". */
  categories: readonly Category[];
  /** Undefined while they load. Empty when that failed. */
  prices: Prices | undefined;
  pricesFailed: boolean;
  /** Asks again for whatever failed. */
  onRetry: () => void;
  status: "failed" | "loading" | "ready";
  /** Every stock in the categories, and the picks that are in none of them. */
  stocks: ReadonlyMap<string, Stock>;
}

const NO_CATEGORIES: readonly Category[] = [];
const NO_PRICES: Prices = new Map();

const stocksIn = (categories: readonly Category[]) =>
  categories.flatMap(({ stocks }) => stocks ?? []);

/** The symbols in the categories, and the picks that are in none: lists change overnight. */
const symbolsFor = (
  categories: readonly Category[],
  picked: readonly string[]
) => {
  const listed = new Set(stocksIn(categories).map(({ symbol }) => symbol));
  return {
    all: [...new Set([...listed, ...picked])],
    unlisted: picked.filter((symbol) => !listed.has(symbol)),
  };
};

/** Starts the requests before the page is there. It reads the same entries, and shows failures. */
export const warmCatalogue = async (queryClient: QueryClient) => {
  try {
    const categories = await queryClient.query(categoriesQuery);
    const { all } = symbolsFor(categories, getWatchlist().symbols);
    await queryClient.query(snapshotsQuery(all));
  } catch {
    // Left to the page.
  }
};

export const useCatalogue = (picked: readonly string[]): Catalogue => {
  const lists = useQuery(categoriesQuery);
  const categories = lists.data ?? NO_CATEGORIES;
  // Nothing more is asked for before the lists are there: every pick would seem to be in none.
  const { all, unlisted } = symbolsFor(categories, lists.data ? picked : []);
  const others = useQuery(stocksQuery(unlisted));
  const prices = useQuery(snapshotsQuery(all));

  const stocks = useMemo(
    () =>
      new Map(
        [...stocksIn(categories), ...(others.data?.stocks ?? [])].map(
          (stock) => [stock.symbol, stock]
        )
      ),
    [categories, others.data]
  );

  const loading = lists.isPending ? "loading" : "failed";
  return {
    categories,
    prices: prices.data ?? (prices.isError ? NO_PRICES : undefined),
    pricesFailed: prices.isError,
    onRetry: () => {
      for (const query of [lists, others, prices]) {
        if (query.isError) {
          void query.refetch();
        }
      }
    },
    status: lists.data ? "ready" : loading,
    stocks,
  };
};
