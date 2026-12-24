import { describe, expect, test } from "bun:test";

import { createDirectory } from "../directory";
import { searchStocks } from "./search";

/** Listed names as Alpaca sends them. */
const LISTED: [symbol: string, name: string, exchange?: string][] = [
  ["AAPL", "Apple Inc. Common Stock"],
  ["BBAG", "JPMorgan BetaBuilders U.S. Aggregate Bond ETF", "ARCA"],
  ["BRK.B", "Berkshire Hathaway Inc. Class B"],
  ["CCEP", "Coca-Cola Europacific Partners plc Ordinary Shares"],
  ["COKE", "Coca-Cola Consolidated, Inc. Common Stock"],
  ["DIS", "The Walt Disney Company"],
  ["ELIL", "Direxion Daily LLY Bull 2X ETF"],
  ["F", "Ford Motor Company"],
  ["F.PRB", "Ford Motor Company 6.20% Notes due June 1, 2059"],
  ["GOOGL", "Alphabet Inc. Class A Common Stock"],
  ["GOOP", "Kurv Yield Premium Strategy Google (GOOGL) ETF", "BATS"],
  ["HIG", "The Hartford Insurance Group, Inc. Common Stock"],
  ["JPM", "JPMorgan Chase & Co."],
  ["KO", "Coca-Cola Company"],
  ["KOD", "Kodiak Sciences Inc Common Stock"],
  ["LLY", "Eli Lilly and Company"],
  ["MCD", "McDonald's Corporation"],
  ["META", "Meta Platforms, Inc. Class A Common Stock"],
  ["MLP", "Maui Land & Pineapple Co."],
  ["PLTA", "ProShares Ultra PLTR", "ARCA"],
  ["PLTR", "Palantir Technologies Inc. Class A Common Stock"],
  ["TSM", "Taiwan Semiconductor Manufacturing Company Ltd."],
];

const listStocks = createDirectory(
  async () =>
    await Promise.resolve(
      LISTED.map(([symbol, name, exchange = "NYSE"]) => ({
        exchange,
        name,
        symbol,
      }))
    )
);

const search = async (text: string) => {
  const found = searchStocks(await listStocks(), text);
  return found.map(({ symbol }) => symbol);
};

describe("searchStocks", () => {
  test.each([
    // The whole name comes before names that only start with it.
    ["coca-cola", ["KO", "CCEP", "COKE"]],
    ["KO", ["KO", "KOD"]],
    // A company comes before its funds and its notes, whatever their symbols.
    ["jpmorgan", ["JPM", "BBAG"]],
    ["ford", ["F", "F.PRB", "HIG"]],
    ["pltr", ["PLTR", "PLTA"]],
    // A first word comes before a symbol, and a whole word before a part of one.
    ["eli", ["LLY", "ELIL"]],
    ["apple", ["AAPL", "MLP"]],
    // Known by another name than the listed one.
    ["google", ["GOOGL", "GOOP"]],
    ["facebook", ["META"]],
    ["tsmc", ["TSM"]],
    ["taiwan semi", ["TSM"]],
  ])("orders the matches for %p", async (text, expected) => {
    expect(await search(text)).toEqual(expected);
  });

  test.each([
    ["  Coca  Cola ", "KO"],
    ["mcdonalds", "MCD"],
    ["McDonald’s", "MCD"],
    ["brk.b", "BRK.B"],
    ["BRK B", "BRK.B"],
    ["walt disney", "DIS"],
    ["the walt disney", "DIS"],
  ])("finds %p however it is typed", async (text, expected) => {
    const [first] = await search(text);
    expect(first).toBe(expected);
  });

  test("lists every stock for no text, and none for punctuation alone", async () => {
    expect(await search("  ")).toHaveLength(LISTED.length);
    expect(await search("...")).toEqual([]);
  });
});
