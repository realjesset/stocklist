import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";

import { snapshotsQuery } from "@/lib/api/queries";
import type { Snapshot } from "@/lib/api/queries";
import { queryClient } from "@/lib/api/query-client";

/** Asks for the prices again if what is there is stale. Whoever shows them is told if it fails. */
const refresh = async (symbols: readonly string[]) => {
  await Promise.allSettled([queryClient.query(snapshotsQuery(symbols))]);
};

/** By symbol: null for a stock without a price, and nothing for one still on its way. */
export type Prices = ReadonlyMap<string, Snapshot | null>;

/**
 * The prices of the symbols, in the same map until one of them changes. They are asked for again
 * for as long as they are kept up to date.
 */
export const usePrices = (symbols: readonly string[], isKept = true) => {
  const { data, isError, isLoadingError, isPlaceholderData, refetch } =
    useQuery({
      ...snapshotsQuery(symbols),
      ...(isKept ? {} : { refetchInterval: false as const }),
    });
  // From here on they are asked for every minute, and before that they may have got old.
  useEffect(() => {
    if (isKept && symbols.length > 0) {
      void refresh(symbols);
    }
  }, [isKept, symbols]);

  // Whatever an answer for these symbols leaves out has no price.
  const settled = isLoadingError || (data !== undefined && !isPlaceholderData);
  const prices = useMemo(() => {
    const known = new Map(data?.map((snapshot) => [snapshot.symbol, snapshot]));
    // By what is asked for: what stands in for an answer can lack some of the symbols.
    return new Map(
      symbols.flatMap((symbol): [string, Snapshot | null][] => {
        const snapshot = known.get(symbol);
        return snapshot || settled ? [[symbol, snapshot ?? null]] : [];
      })
    );
  }, [data, settled, symbols]);
  return { isError, isLoadingError, prices, refetch };
};
