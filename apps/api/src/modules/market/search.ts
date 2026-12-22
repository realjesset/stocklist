import type { Stock } from "../../providers/contract";

/** 0 is the best match; null is no match. `query` is upper case. */
const rank = ({ name, symbol }: Stock, query: string) => {
  if (symbol === query) {
    return 0;
  }
  if (symbol.startsWith(query)) {
    return 1;
  }
  const at = name.toUpperCase().indexOf(query);
  if (at === -1) {
    return null;
  }
  return at === 0 ? 2 : 3;
};

const bySymbol = (a: Stock, b: Stock) => {
  if (a.symbol === b.symbol) {
    return 0;
  }
  return a.symbol < b.symbol ? -1 : 1;
};

/**
 * Stocks whose symbol starts with the text or whose name contains it, best match first and
 * then by symbol, so that pages do not depend on the provider's order.
 */
export const searchStocks = (stocks: Stock[], text: string) => {
  const query = text.trim().toUpperCase();
  if (!query) {
    return stocks.toSorted(bySymbol);
  }
  return stocks
    .flatMap((stock) => {
      const score = rank(stock, query);
      return score === null ? [] : [{ score, stock }];
    })
    .toSorted((a, b) => a.score - b.score || bySymbol(a.stock, b.stock))
    .map(({ stock }) => stock);
};
