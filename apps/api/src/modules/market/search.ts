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
  /** "Mi-Crotech": the start of the name, but for its spacing. */
  looseStart: number;
  /** "Advanced Micro Devices" */
  laterWords: number;
  /** "Applied Microsystems" */
  laterWordStart: number;
  /** "Supermicro" */
  insideWord: number;
}

/*
 * Where each fit comes in the results, lowest first. A company whose name has the text at the
 * start of a word comes before any fund or other security whose name does: "schwab" is Charles
 * Schwab, and not the funds that have Schwab as their first word. Only the whole name of a fund
 * comes before that. A company with the text inside a word comes after the funds: "ipath" is the
 * iPath notes before UiPath.
 */
const COMPANY: Places = {
  symbol: 0,
  wholeName: 1,
  firstWords: 3,
  symbolStart: 4,
  nameStart: 6,
  looseStart: 7,
  laterWords: 8,
  laterWordStart: 9,
  insideWord: 15,
};
const OTHER: Places = {
  symbol: 0,
  wholeName: 2,
  symbolStart: 5,
  firstWords: 10,
  nameStart: 11,
  looseStart: 12,
  laterWords: 13,
  laterWordStart: 14,
  insideWord: 16,
};

/** The text someone typed, in the forms that names are compared with. */
interface Query {
  /** Several words of one letter each: "S P". */
  isInitials: boolean;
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
  isInitials: /^\S(?: \S)+$/u.test(text),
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
  // At the start of a name, spaces do not count: "jp morgan" and "us bancorp".
  const { length } = query.joined;
  if (joined.startsWith(query.joined)) {
    if (joined.length === length) {
      return "wholeName";
    }
    if (wordEnds.includes(length)) {
      return "firstWords";
    }
    if (name.startsWith(query.start)) {
      return "nameStart";
    }
    // Nor do they while the last word is being typed: "us banc", "cocacol" and "exxon mobi". But
    // letters that each stand alone are not the start of one word, or "s&p" would find every
    // name that starts with "Sp".
    if (!query.isInitials || wordEnds.some((end) => end < length)) {
      return "looseStart";
    }
  }
  const at = name.indexOf(query.start);
  if (at !== -1) {
    return name.includes(query.whole, at) ? "laterWords" : "laterWordStart";
  }
  // Several words would be found across two words of a name: "at t" in "Ormat Technologies".
  return query.isOneWord && name.includes(query.text) ? "insideWord" : null;
};

/** The best place a stock has by its symbol or any of its names, or infinity for no match. */
const placeOf = (
  { searchable: { isCompany, names, symbol, symbolJoined } }: ListedStock,
  query: Query
) => {
  const places = isCompany ? COMPANY : OTHER;
  if (symbol === query.text) {
    return places.symbol;
  }
  // A class of shares is typed with its dot or without: "brk.b" and "brkb". A preferred share
  // keeps it, or "fp" would be F.PRB.
  let best =
    symbol.startsWith(query.text) ||
    (isCompany && symbolJoined.startsWith(query.text))
      ? places.symbolStart
      : Infinity;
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
  if (shorter === query) {
    return found;
  }
  // People say "the home depot" and "the boeing", which are listed without it. So the answer is
  // that of the text without "the", after the companies whose names do say "The": "the t" is The
  // Trade Desk before T-Mobile.
  return [
    ...new Set([
      ...found.filter(({ searchable }) => searchable.isCompany),
      ...find(stocks, shorter),
      ...found,
    ]),
  ];
};
