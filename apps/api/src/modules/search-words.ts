import type { Stock } from "../providers/contract";
import { isOtherSecurity } from "./short-name";

/** What people call a company whose listed name does not say so. */
const ALSO_KNOWN_AS = new Map([
  ["GOOG", "Google"],
  ["GOOGL", "Google"],
  ["META", "Facebook"],
]);

/** Some funds only show it by their brand: "ProShares Ultra Silver". */
const FUND = /\b(?:ETFs?|ETNs?|Funds?|iShares|ProShares)\b/iu;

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
export const withoutThe = (text: string) => text.replace(/^THE (?=.)/u, "");

/** What search compares with, made once per stock and not on every search. */
export interface Searchable {
  /** False for funds, preferred shares, warrants and the like. */
  isCompany: boolean;
  names: readonly string[];
  symbol: string;
}

/** `stock` is as the provider lists it, and `shortName` what the API calls it. */
export const toSearchable = (
  { exchange, name, symbol }: Stock,
  shortName: string
): Searchable => ({
  isCompany: !(
    exchange === FUND_EXCHANGE ||
    FUND.test(name) ||
    isOtherSecurity(name)
  ),
  // "TSMC" and "Taiwan Semiconductor" both find it.
  names: [
    ...new Set(
      [shortName, name, ALSO_KNOWN_AS.get(symbol) ?? ""]
        .filter(Boolean)
        .map((text) => withoutThe(words(text)))
    ),
  ],
  symbol: words(symbol),
});
