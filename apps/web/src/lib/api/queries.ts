import { keepPreviousData } from "@tanstack/react-query";
import type { GetData } from "treaty-query";

import { helpers } from "./client";
import type { client } from "./client";

/*
 * Everything the app reads from the API: one entry per endpoint, with how long its answer stays
 * fresh. An entry is the options object of TanStack Query, so it works everywhere:
 *
 *   const { data } = useQuery(categoriesQuery);          in a component
 *   void queryClient.query(categoriesQuery);             in a route's loader, to start it early
 *   queryClient.invalidateQueries(categoriesQuery);      to ask again
 *
 * To read another endpoint, add an entry: `helpers.api.<route>.get.queryOptions(input, options)`.
 * Its input and its answer are typed by the API's own code, and the key is made from both. What
 * every request shares, such as when to try again, is in `query-client.ts`.
 */

const MINUTE_MS = 60_000;

export type Category = GetData<typeof client.api.categories.get>[number];
export type Stock = GetData<typeof client.api.stocks.get>["stocks"][number];
export type Snapshot = GetData<typeof client.api.snapshots.get>[number];
/** By symbol. One that is not in it has no price. */
export type Prices = ReadonlyMap<string, Snapshot>;

/** Sorted, so that the same symbols in another order are the same request. */
const joined = (symbols: readonly string[]) => symbols.toSorted().join(",");

/** The categories in the order to show them, each with its stocks. The lists change once a day. */
export const categoriesQuery = helpers.api.categories.get.queryOptions(
  undefined,
  {
    staleTime: 60 * MINUTE_MS,
    // The API tries a category that it could not load again after a minute.
    refetchInterval: ({ state }) =>
      state.data?.some(({ stocks }) => stocks === null) === true
        ? MINUTE_MS
        : false,
  }
);

/** The names of up to 100 stocks. */
export const stocksQuery = (symbols: readonly string[]) =>
  helpers.api.stocks.get.queryOptions(
    { query: { limit: 100, symbols: joined(symbols) } },
    { enabled: symbols.length > 0, staleTime: 60 * MINUTE_MS }
  );

// Out here, so that it is the same function every time: the map is then only made again when a
// price has changed, and the prices that have not are the same objects in it.
const bySymbol = (snapshots: Snapshot[]): Prices =>
  new Map(snapshots.map((snapshot) => [snapshot.symbol, snapshot]));

/** The prices of up to 200 stocks, asked for again every minute while they are on the page. */
export const snapshotsQuery = (symbols: readonly string[]) =>
  helpers.api.snapshots.get.queryOptions(
    { query: { symbols: joined(symbols) } },
    {
      enabled: symbols.length > 0,
      select: bySymbol,
      staleTime: MINUTE_MS,
      // Other symbols: the prices that are known stay until the new ones are here.
      placeholderData: keepPreviousData,
      // After a failure it is up to the page to offer another try.
      refetchInterval: ({ state }) =>
        state.status === "error" ? false : MINUTE_MS,
    }
  );
