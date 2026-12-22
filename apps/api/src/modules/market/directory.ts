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
 * Keeps the provider's stock list in memory, sorted by symbol. Providers have no search of
 * their own, so every search needs the whole list, and it changes about once a day.
 *
 * Only the first caller waits for the provider. Once the list is an hour old, the next call
 * still gets it at once and starts a refresh behind it.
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
    } finally {
      loading = undefined;
    }
  };

  /** Callers that arrive during a load share it. */
  const refresh = async () => {
    loading ??= read();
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
