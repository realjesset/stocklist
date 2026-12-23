import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { snapshotsQuery } from "@/lib/api/queries";
import type { Snapshot } from "@/lib/api/queries";

/** By symbol: null for a stock without a price, and nothing for one still on its way. */
export type Prices = ReadonlyMap<string, Snapshot | null>;

/** The prices of the symbols, in the same map until one of them changes. */
export const usePrices = (symbols: readonly string[]) => {
  const { data, isError, isLoadingError, isPlaceholderData, refetch } =
    useQuery(snapshotsQuery(symbols));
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
  return { isError, isLoadingError, prices, refetch };
};
