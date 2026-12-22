import type { Stock } from "../../providers/contract";

const FRESH_MS = 60 * 60 * 1000;
const RETRY_MS = 60 * 1000;

const bySymbol = (a: Stock, b: Stock) => {
  if (a.symbol === b.symbol) {
    return 0;
  }
  return a.symbol < b.symbol ? -1 : 1;
};

/**
 * Keeps the provider's stock list in memory, sorted by symbol. The provider contract has no
 * search, so every search needs the whole list. Search keeps this order among equal matches,
 * which is what makes pages independent of the provider's order.
 *
 * Until a first list has loaded, every call asks the provider, and calls that overlap share
 * one request. After that the list is returned at once, however old it is. A call that finds
 * it over an hour old (Alpaca's changes about once a day) starts a refresh behind it, and a
 * failed refresh is tried again after a minute.
 */
export const createDirectory = (load: () => Promise<Stock[]>) => {
  let stocks: readonly Stock[] | undefined;
  let refreshAt = 0;
  let loading: Promise<readonly Stock[]> | undefined;

  const read = async () => {
    try {
      const loaded = await load();
      stocks = loaded.toSorted(bySymbol);
      refreshAt = Date.now() + FRESH_MS;
      return stocks;
    } catch (error) {
      refreshAt = Date.now() + RETRY_MS;
      throw error;
    }
  };

  /** Callers that arrive during a load share it. */
  const refresh = async () => {
    loading ??= read().finally(() => {
      loading = undefined;
    });
    return await loading;
  };

  const refreshBehind = async () => {
    try {
      await refresh();
    } catch (error) {
      console.error(
        "Could not refresh the stock list, keeping the old one",
        error
      );
    }
  };

  return async (): Promise<readonly Stock[]> => {
    if (!stocks) {
      return await refresh();
    }
    if (Date.now() >= refreshAt && !loading) {
      void refreshBehind();
    }
    return stocks;
  };
};
