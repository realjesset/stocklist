import type { ListedStock } from "../directory";
import { withoutThe, words } from "../search-words";

/** How well a name fits, from 0 for the best. Null is no match. */
const rankName = (name: string, query: string) => {
  if (name === query) {
    return 1;
  }
  if (name.startsWith(`${query} `)) {
    return 2;
  }
  // 3 is a symbol that starts with the text.
  if (name.startsWith(query)) {
    return 4;
  }
  if (` ${name} `.includes(` ${query} `)) {
    return 5;
  }
  if (name.includes(` ${query}`)) {
    return 6;
  }
  return name.includes(query) ? 7 : null;
};

const rank = (
  { searchable: { names, symbol } }: ListedStock,
  query: string,
  nameQuery: string
) => {
  if (symbol === query) {
    return 0;
  }
  let best = symbol.startsWith(query) ? 3 : null;
  for (const name of names) {
    const place = rankName(name, nameQuery);
    if (place !== null && (best === null || place < best)) {
      best = place;
    }
  }
  return best;
};

/**
 * Stocks whose symbol starts with the text or whose name contains it, best match first: the
 * symbol itself, then the whole name, then names that start with the text as whole words, then
 * symbols that start with it, then the rest. Punctuation and case do not matter.
 *
 * Among equal matches, companies come before funds and other securities, so that JPMorgan Chase
 * is not lost among its own ETFs. Those still equal keep the order they came in.
 */
export const searchStocks = (stocks: readonly ListedStock[], text: string) => {
  if (!text.trim()) {
    return stocks;
  }
  const query = words(text);
  // Nothing but punctuation, which would be found in every name.
  if (!query) {
    return [];
  }
  const nameQuery = withoutThe(query);
  return stocks
    .flatMap((stock) => {
      const place = rank(stock, query, nameQuery);
      return place === null ? [] : [{ place, stock }];
    })
    .toSorted(
      (a, b) =>
        a.place - b.place ||
        Number(b.stock.searchable.isCompany) -
          Number(a.stock.searchable.isCompany)
    )
    .map(({ stock }) => stock);
};
