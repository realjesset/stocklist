import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { categoriesQuery } from "@/lib/api/queries";
import type { Stock } from "@/lib/api/queries";
import { getWatchlist } from "@/lib/watchlist/store";

/* What the search has to offer before anything is typed. */

export interface Group {
  items: readonly Stock[];
  name: string;
}

const MOST = 5;

/** The stocks last opened from the search, the latest first. They last as long as the visit. */
let recent: readonly Stock[] = [];

export const remember = (stock: Stock) => {
  recent = [
    stock,
    ...recent.filter(({ symbol }) => symbol !== stock.symbol),
  ].slice(0, MOST);
};

/**
 * The stocks opened before, and some others of a category that was picked and is not all on the
 * watchlist. Both are as they were when the search came up: nothing moves while it is there.
 */
export const useSuggestions = (): readonly Group[] => {
  const before = useMemo(() => ({ ...getWatchlist(), recent }), []);
  const { data: categories } = useQuery(categoriesQuery);

  return useMemo(() => {
    const known = new Set([
      ...before.symbols,
      ...before.recent.map(({ symbol }) => symbol),
    ]);
    const offered = (categories ?? [])
      .map(({ id, name, stocks }) => ({
        isPicked: before.categories.includes(id),
        items: (stocks ?? [])
          .filter(({ symbol }) => !known.has(symbol))
          .slice(0, MOST),
        name: `More in ${name}`,
      }))
      .filter(({ items }) => items.length > 0);
    const more = offered.find(({ isPicked }) => isPicked) ?? offered.at(0);

    return [
      ...(before.recent.length > 0
        ? [{ items: before.recent, name: "Recent" }]
        : []),
      ...(more ? [{ items: more.items, name: more.name }] : []),
    ];
  }, [before, categories]);
};
