import type { ListedStock } from "../directory";

/** 0 is the best match; null is no match. `query` is upper case. */
const rank = ({ fullName, name, symbol }: ListedStock, query: string) => {
  if (symbol === query) {
    return 0;
  }
  if (symbol.startsWith(query)) {
    return 1;
  }
  // "TSMC" and "Taiwan Semiconductor" both find it.
  const places = [name, fullName].map((text) =>
    text.toUpperCase().indexOf(query)
  );
  if (places.includes(0)) {
    return 2;
  }
  return places.some((place) => place > 0) ? 3 : null;
};

/**
 * Stocks whose symbol starts with the text or whose name contains it, best match first.
 * Equal matches keep the order they came in.
 */
export const searchStocks = (stocks: readonly ListedStock[], text: string) => {
  const query = text.trim().toUpperCase();
  if (!query) {
    return stocks;
  }
  return stocks
    .flatMap((stock) => {
      const score = rank(stock, query);
      return score === null ? [] : [{ score, stock }];
    })
    .toSorted((a, b) => a.score - b.score)
    .map(({ stock }) => stock);
};
