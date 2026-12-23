import { infiniteQueryOptions, keepPreviousData } from "@tanstack/react-query";
import type { GetData } from "treaty-query";

import { helpers } from "./client";
import type { client } from "./client";

/*
 * Everything the app reads from the API: one entry per endpoint, with how long its answer stays
 * fresh. An entry is an options object of TanStack Query:
 *
 *   const { data } = useQuery(categoriesQuery);            in a component
 *   await queryClient.query(categoriesQuery);              in a loader; throws when it fails
 *   await queryClient.invalidateQueries(categoriesQuery);  to ask again
 *
 * To read another endpoint, add an entry: `helpers.api.<route>.get.queryOptions(input, options)`.
 * The API's own code types the input and the answer, and the cache key is the route with the
 * input. `enabled`, `placeholderData` and `refetchInterval` only work in components. When to try
 * again is the same for all of them: see `query-client.ts`.
 *
 * Not everything is a plain read:
 * - Changing something: `helpers.api.<route>.post.mutationOptions()`, for `useMutation`.
 * - Page after page: `infiniteQueryOptions` of TanStack Query, as in `newsQuery`. The function of
 *   each page comes from the `queryOptions` for its cursor, so that errors stay alike.
 * - Live prices: a socket, which is no query. See `live-prices.ts`.
 */

const MINUTE_MS = 60_000;

export type Category = GetData<typeof client.api.categories.get>[number];
export type Stock = GetData<typeof client.api.stocks.get>["stocks"][number];
export type Snapshot = GetData<typeof client.api.snapshots.get>[number];
type History = GetData<typeof client.api.history.get>;
/** How far back a chart goes. */
export type Range = History["range"];
export type Article = GetData<typeof client.api.news.get>["articles"][number];
export type StockHistory = History["stocks"][number];
export type Bar = StockHistory["bars"][number];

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

/** Up to 200 stocks by their symbols, for their names. */
export const stocksBySymbolsQuery = (symbols: readonly string[]) =>
  helpers.api.stocks.get.queryOptions(
    { query: { limit: 200, symbols: joined(symbols) } },
    {
      enabled: symbols.length > 0,
      placeholderData: keepPreviousData,
      staleTime: 60 * MINUTE_MS,
    }
  );

/** The prices of up to 200 stocks, asked for again every minute while they are on the page. */
export const snapshotsQuery = (symbols: readonly string[]) =>
  helpers.api.snapshots.get.queryOptions(
    { query: { symbols: joined(symbols) } },
    {
      enabled: symbols.length > 0,
      staleTime: MINUTE_MS,
      // For other symbols, the answer from before stays until the new one is here.
      placeholderData: keepPreviousData,
      // Until there is a first answer, trying again is up to the page.
      refetchInterval: ({ state }) =>
        state.data === undefined && state.status === "error"
          ? false
          : MINUTE_MS,
    }
  );

/**
 * The bars for the charts of up to 200 stocks. They end about 15 minutes ago. The more stocks, the
 * slower: a long list asks for a few at a time, as `features/watchlist/holdings.ts` does.
 */
export const historyQuery = (symbols: readonly string[], range: Range) =>
  helpers.api.history.get.queryOptions(
    { query: { range, symbols: joined(symbols) } },
    {
      enabled: symbols.length > 0,
      staleTime: 5 * MINUTE_MS,
      refetchInterval: ({ state }) =>
        state.data === undefined && state.status === "error"
          ? false
          : 5 * MINUTE_MS,
    }
  );

/** The past week's news about up to 200 stocks, newest first and page after page. */
export const newsQuery = (symbols: readonly string[]) => {
  const pageFrom = (cursor: string) =>
    helpers.api.news.get.queryOptions({
      query: {
        limit: 20,
        symbols: joined(symbols),
        ...(cursor !== "" && { cursor }),
      },
    });
  const { queryKey } = pageFrom("");

  return infiniteQueryOptions({
    queryKey: [...queryKey, "pages"],
    initialPageParam: "",
    queryFn: async ({ client: queryClient, meta, pageParam, signal }) =>
      await pageFrom(pageParam).queryFn({
        client: queryClient,
        meta,
        queryKey,
        signal,
      }),
    getNextPageParam: ({ nextCursor }) => nextCursor,
    enabled: symbols.length > 0,
    staleTime: 5 * MINUTE_MS,
  });
};
