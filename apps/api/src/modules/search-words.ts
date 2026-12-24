import type { Stock } from "../providers/contract";

/** What people call a company whose listed name does not say so. */
const ALSO_KNOWN_AS = new Map([
  ["GOOG", "Google"],
  ["GOOGL", "Google"],
  ["META", "Facebook"],
]);

/**
 * Words in a listed name that say it is a fund or another security than the company's shares.
 * A partnership's shares are its "Common Units". Some funds only show it by their brand.
 */
const NOT_A_COMPANY =
  /\b(?:ETFs?|ETNs?|Funds?|iShares|ProShares|Bonds|Debentures?|Notes?|Preference|(?<!^)Preferred|Rights?|STRATS|Warrants?|(?<!Common )Units?)\b/iu;

/**
 * What an American depositary share stands for. It is the company's listing whatever that is:
 * "Preferred Shares" for Banco Bradesco, "the right to receive" shares for America Movil.
 */
const ADS_TERMS = /\bAmerican Deposit[ao]ry Shares?\b.*$/iu;

/** A preferred share: "F.PRB". One letter is a share class: "BRK.B". */
const NOT_A_SHARE = /\.PR/u;

/** Lists funds and next to nothing else. */
const FUND_EXCHANGE = "ARCA";

/** Upper case, with single spaces for punctuation: "Coca-Cola" and "coca cola" are the same. */
export const words = (text: string) =>
  text
    .toUpperCase()
    // "McDonald's" is one word, and people type "mcdonalds".
    .replaceAll(/['’]/gu, "")
    .replaceAll(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Takes `words`. "The Walt Disney Company" starts with "Walt" to those who look for it. */
export const withoutThe = (text: string) => text.replace(/^THE /u, "");

export const withoutSpaces = (text: string) => text.replaceAll(" ", "");

/** One name of a stock, as search compares it. */
export interface SearchableName {
  /** The words run together: "JPMORGANCHASE". */
  joined: string;
  /** How long `joined` is after each word: 8 and 13. */
  wordEnds: readonly number[];
  /** With a space on both sides of every word: " JPMORGAN CHASE ". */
  words: string;
}

const toName = (text: string): SearchableName => {
  let length = 0;
  return {
    joined: withoutSpaces(text),
    wordEnds: text.split(" ").map((word) => {
      length += word.length;
      return length;
    }),
    words: ` ${text} `,
  };
};

/** What search compares with, made once per stock and not on every search. */
export interface Searchable {
  /** False for funds, preferred shares, warrants and the like. */
  isCompany: boolean;
  names: readonly SearchableName[];
  /** "BRK B" */
  symbol: string;
  /** "BRKB" */
  symbolJoined: string;
}

/** `stock` is as the provider lists it, and `shortName` what the API calls it. */
export const toSearchable = (
  { exchange, name, symbol }: Stock,
  shortName: string
): Searchable => {
  const symbolWords = words(symbol);
  return {
    isCompany: !(
      exchange === FUND_EXCHANGE ||
      NOT_A_SHARE.test(symbol) ||
      NOT_A_COMPANY.test(name.replace(ADS_TERMS, ""))
    ),
    // "TSMC" and "Taiwan Semiconductor" both find it, and so do "Walt Disney" and "The Walt Disney".
    names: [
      ...new Set(
        [shortName, name, ALSO_KNOWN_AS.get(symbol) ?? ""]
          .map(words)
          .filter(Boolean)
          .flatMap((text) => [text, withoutThe(text)])
      ),
    ].map(toName),
    symbol: symbolWords,
    symbolJoined: withoutSpaces(symbolWords),
  };
};
