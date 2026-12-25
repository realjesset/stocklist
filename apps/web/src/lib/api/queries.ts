import { infiniteQueryOptions, keepPreviousData } from "@tanstack/react-query";
import type { QueryKey } from "@tanstack/react-query";
import type { GetData } from "treaty-query";

import { helpers } from "./client";
import type { client } from "./client";
import { queryClient } from "./query-client";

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
type StockPage = GetData<typeof client.api.stocks.get>;
type History = GetData<typeof client.api.history.get>;
/** How far back a chart goes. */
export type Range = History["range"];
export type Article = GetData<typeof client.api.news.get>["articles"][number];
export type StockHistory = History["stocks"][number];
export type Bar = StockHistory["bars"][number];

/** Sorted, so that the same symbols in another order are the same request. */
const joined = (symbols: readonly string[]) => symbols.toSorted().join(",");

/** The key that every answer of a route starts with: the last part is what was asked for. */
const routeOf = ({ queryKey }: { queryKey: QueryKey }) => queryKey.slice(0, -1);

const ROUTES = {
  history: routeOf(
    helpers.api.history.get.queryOptions({
      query: { range: "1D", symbols: "" },
    })
  ),
  snapshots: routeOf(
    helpers.api.snapshots.get.queryOptions({ query: { symbols: "" } })
  ),
  stocks: routeOf(helpers.api.stocks.get.queryOptions()),
};

/**
 * What a route has said of these symbols in answers for others, the latest of each, and when it
 * said the oldest of that. It can lack some of them.
 *
 * - With all of them, it is as good as an answer of their own (`initialData`): a stock that is
 *   opened from the watchlist is not asked for again until what the list has is stale.
 * - With some, it stands in until their own is here (`placeholderData`): one stock more on the
 *   watchlist does not start from nothing.
 */
const knownOf = <Answer, Item extends { symbol: string }>(
  answers: readonly [QueryKey, Answer | undefined][],
  itemsIn: (answer: Answer) => readonly Item[],
  symbols: readonly string[]
) => {
  const wanted = new Set(symbols);
  const known = new Map<string, { at: number; item: Item }>();
  const byAge = answers
    .map(([key, answer]) => ({
      answer,
      at: queryClient.getQueryState(key)?.dataUpdatedAt ?? 0,
    }))
    .toSorted((a, b) => a.at - b.at);
  for (const { answer, at } of byAge) {
    for (const item of answer === undefined ? [] : itemsIn(answer)) {
      if (wanted.has(item.symbol)) {
        known.set(item.symbol, { at, item });
      }
    }
  }
  const found = [...known.values()];
  return found.length === 0
    ? undefined
    : {
        at: Math.min(...found.map(({ at }) => at)),
        isAll: known.size === wanted.size,
        items: found.map(({ item }) => item),
      };
};

/** What a query starts with, from what its route has said in answers for others. */
const startingFrom = <Answer, Item>(
  find: () => { at: number; isAll: boolean; items: Item[] } | undefined,
  answerOf: (items: Item[]) => Answer
) => ({
  initialData: () => {
    const known = find();
    return known?.isAll === true ? answerOf(known.items) : undefined;
  },
  initialDataUpdatedAt: () => find()?.at,
  placeholderData: () => {
    const known = find();
    return known && answerOf(known.items);
  },
});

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
      staleTime: 60 * MINUTE_MS,
      ...startingFrom(
        () =>
          knownOf(
            queryClient.getQueriesData<StockPage>({ queryKey: ROUTES.stocks }),
            ({ stocks }) => stocks,
            symbols
          ),
        (stocks) => ({ stocks, total: stocks.length })
      ),
    }
  );

/** The most results of a search: whoever does not find it among these types on. */
const MOST_RESULTS = 50;

/** The stocks that fit the text, the best at the top: the API puts them in order. */
export const searchQuery = (text: string) =>
  helpers.api.stocks.get.queryOptions(
    { query: { limit: MOST_RESULTS, q: text } },
    {
      enabled: text !== "",
      // The list stays while the next one is on its way, and does not flicker with every letter.
      placeholderData: keepPreviousData,
      staleTime: 15 * MINUTE_MS,
    }
  );

/** The prices of up to 200 stocks, asked for again every minute while they are on the page. */
export const snapshotsQuery = (symbols: readonly string[]) =>
  helpers.api.snapshots.get.queryOptions(
    { query: { symbols: joined(symbols) } },
    {
      enabled: symbols.length > 0,
      staleTime: MINUTE_MS,
      ...startingFrom(
        () =>
          knownOf(
            queryClient.getQueriesData<Snapshot[]>({
              queryKey: ROUTES.snapshots,
            }),
            (answer) => answer,
            symbols
          ),
        (snapshots) => snapshots
      ),
      // Until there is a first answer, trying again is up to the page.
      refetchInterval: ({ state }) =>
        state.data === undefined && state.status === "error"
          ? false
          : MINUTE_MS,
    }
  );

const findBars = (symbols: readonly string[], range: Range) =>
  knownOf(
    queryClient.getQueriesData<History>({ queryKey: ROUTES.history }),
    (answer) => (answer.range === range ? answer.stocks : []),
    symbols
  );

/**
 * The bars for the charts of up to 200 stocks. They end about 15 minutes ago. The more stocks, the
 * slower: a long list asks for a few at a time, as `features/stock/stocks.ts` does.
 */
export const historyQuery = (symbols: readonly string[], range: Range) =>
  helpers.api.history.get.queryOptions(
    { query: { range, symbols: joined(symbols) } },
    {
      enabled: symbols.length > 0,
      // The ranges that are loaded ahead are there for whoever comes back to the page too.
      gcTime: 30 * MINUTE_MS,
      staleTime: 5 * MINUTE_MS,
      ...startingFrom(
        () => findBars(symbols, range),
        (stocks): History => ({ range, stocks })
      ),
      refetchInterval: ({ state }) =>
        state.data === undefined && state.status === "error"
          ? false
          : 5 * MINUTE_MS,
    }
  );

/** The bars of that range that came with other symbols, for as long as their own are not here. */
export const knownHistory = (
  symbols: readonly string[],
  range: Range
): History | undefined => {
  const known = findBars(symbols, range);
  return known && { range, stocks: known.items };
};

/** The past week's news about up to 200 stocks, newest first and page after page. */
export const newsQuery = (symbols: readonly string[], limit = 20) => {
  const pageFrom = (cursor: string) =>
    helpers.api.news.get.queryOptions({
      query: {
        limit,
        symbols: joined(symbols),
        ...(cursor !== "" && { cursor }),
      },
    });
  const { queryKey } = pageFrom("");

  return infiniteQueryOptions({
    queryKey: [...queryKey, "pages"],
    initialPageParam: "",
    queryFn: async ({ client: cache, meta, pageParam, signal }) =>
      await pageFrom(pageParam).queryFn({
        client: cache,
        meta,
        queryKey,
        signal,
      }),
    getNextPageParam: ({ nextCursor }) => nextCursor,
    enabled: symbols.length > 0,
    staleTime: 5 * MINUTE_MS,
  });
};
