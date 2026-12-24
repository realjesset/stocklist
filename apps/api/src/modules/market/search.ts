import type { ListedStock } from "../directory";
import { withoutSpaces, withoutThe, words } from "../search-words";
import type { SearchableName } from "../search-words";

/** The ways a stock can fit the text. The comments are for the text "micro". */
interface Places {
  /** The symbol is MICRO. */
  symbol: number;
  /** "Micro" */
  wholeName: number;
  /** "Micro Focus" */
  firstWords: number;
  /** The symbol is MICROX. */
  symbolStart: number;
  /** "Microsoft" */
  nameStart: number;
  /** "Advanced Micro Devices" */
  laterWords: number;
  /** "Applied Microsystems" */
  laterWordStart: number;
  /** "Supermicro" */
  insideWord: number;
}

/*
 * Where each fit comes in the results, lowest first. A company whose name fits comes before any
 * fund or other security whose name does, however well: "schwab" is Charles Schwab, and not the
 * funds that have Schwab as their first word.
 */
const COMPANY: Places = {
  symbol: 0,
  wholeName: 1,
  firstWords: 3,
  symbolStart: 4,
  nameStart: 6,
  laterWords: 7,
  laterWordStart: 8,
  insideWord: 13,
};
const OTHER: Places = {
  symbol: 0,
  wholeName: 2,
  symbolStart: 5,
  firstWords: 9,
  nameStart: 10,
  laterWords: 11,
  laterWordStart: 12,
  insideWord: 14,
};

/** The text someone typed, in the forms that names are compared with. */
interface Query {
  isOneWord: boolean;
  /** "COCACOLA" */
  joined: string;
  /** " COCA COLA", for words that start with it. */
  start: string;
  /** "COCA COLA" */
  text: string;
  /** " COCA COLA ", for whole words. */
  whole: string;
}

const toQuery = (text: string): Query => ({
  isOneWord: !text.includes(" "),
  joined: withoutSpaces(text),
  start: ` ${text}`,
  text,
  whole: ` ${text} `,
});

const fitName = (
  { joined, wordEnds, words: name }: SearchableName,
  query: Query
): keyof Places | null => {
  // For the first words of a name, spaces do not count: "jp morgan" and "us bancorp". They do for
  // a part of a word, or "s&p" would find every name that starts with "Sp".
  if (joined.startsWith(query.joined)) {
    if (joined.length === query.joined.length) {
      return "wholeName";
    }
    if (wordEnds.includes(query.joined.length)) {
      return "firstWords";
    }
  }
  const at = name.indexOf(query.start);
  if (at === 0) {
    return "nameStart";
  }
  if (at !== -1) {
    return name.includes(query.whole, at) ? "laterWords" : "laterWordStart";
  }
  // Several words would be found across two words of a name: "at t" in "Ormat Technologies".
  return query.isOneWord && name.includes(query.text) ? "insideWord" : null;
};

/** The best place a stock has by its symbol or any of its names, or infinity for no match. */
const placeOf = (
  { searchable: { isCompany, names, symbol } }: ListedStock,
  query: Query
) => {
  const places = isCompany ? COMPANY : OTHER;
  if (symbol === query.text) {
    return places.symbol;
  }
  let best = symbol.startsWith(query.text) ? places.symbolStart : Infinity;
  for (const name of names) {
    const fit = fitName(name, query);
    if (fit !== null) {
      best = Math.min(best, places[fit]);
    }
  }
  return best;
};

const find = (stocks: readonly ListedStock[], text: string) => {
  const query = toQuery(text);
  return stocks
    .flatMap((stock) => {
      const place = placeOf(stock, query);
      return place === Infinity ? [] : [{ place, stock }];
    })
    .toSorted((a, b) => a.place - b.place)
    .map(({ stock }) => stock);
};

/**
 * Stocks whose symbol starts with the text or whose name contains it, best match first.
 * Punctuation and case do not matter. Equal matches keep the order they came in.
 */
export const searchStocks = (stocks: readonly ListedStock[], text: string) => {
  if (!text.trim()) {
    return stocks;
  }
  const query = words(text);
  // Nothing but punctuation.
  if (!query) {
    return [];
  }
  const found = find(stocks, query);
  const shorter = withoutThe(query);
  // People say "the home depot", and it is listed as "Home Depot".
  return found.length === 0 && shorter !== query
    ? find(stocks, shorter)
    : found;
};
