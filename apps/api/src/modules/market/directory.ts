import { keepInMemory } from "../../lib/keep-in-memory";
import type { Stock } from "../../providers/contract";

const HOUR_MS = 60 * 60 * 1000;

const bySymbol = (a: Stock, b: Stock) => {
  if (a.symbol === b.symbol) {
    return 0;
  }
  return a.symbol < b.symbol ? -1 : 1;
};

/** Every stock the provider can price, sorted by symbol. */
export type ListStocks = () => Promise<readonly Stock[]>;

/**
 * Keeps the provider's stock list in memory, sorted by symbol. The provider contract has no
 * search, so every search needs the whole list. Search keeps this order among equal matches,
 * which is what makes pages independent of the provider's order.
 *
 * It is refreshed hourly while in use; Alpaca's changes about once a day.
 */
export const createDirectory = (load: () => Promise<Stock[]>): ListStocks =>
  keepInMemory(
    async () => {
      const stocks = await load();
      return stocks.toSorted(bySymbol);
    },
    { freshMs: HOUR_MS, name: "the stock list" }
  );
