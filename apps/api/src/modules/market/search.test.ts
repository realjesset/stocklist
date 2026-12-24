import { describe, expect, test } from "bun:test";

import { createDirectory } from "../directory";
import { searchStocks } from "./search";

/** Listed names and exchanges as Alpaca sends them. */
const LISTED: [symbol: string, name: string, exchange: string][] = [
  ["AAPL", "Apple Inc. Common Stock", "NASDAQ"],
  ["AEG", "Aegon Ltd.", "NYSE"],
  ["AENTW", "Alliance Entertainment Holding Corporation Warrant", "NASDAQ"],
  [
    "AFGB",
    "American Financial Group, Inc. 5.875% Subordinated Debentures due 2059",
    "NYSE",
  ],
  ["AHR", "American Healthcare REIT, Inc.", "NYSE"],
  ["AIRS", "AirSculpt Technologies, Inc. Common Stock", "NASDAQ"],
  ["AMD", "Advanced Micro Devices, Inc. Common Stock", "NASDAQ"],
  ["APD", "Air Products & Chemicals, Inc.", "NYSE"],
  ["ARCC", "Ares Capital Corporation Common Stock", "NASDAQ"],
  [
    "ARLP",
    "Alliance Resource Partners, L.P. Common Units representing Limited Partners Interests",
    "NASDAQ",
  ],
  ["BBAG", "JPMorgan BetaBuilders U.S. Aggregate Bond ETF", "BATS"],
  ["BRK.B", "BERKSHIRE HATHAWAY Class B", "NYSE"],
  ["CCEP", "Coca-Cola Europacific Partners plc Ordinary Shares", "NASDAQ"],
  ["COKE", "Coca-Cola Consolidated, Inc. Common Stock", "NASDAQ"],
  [
    "CRBD",
    "Corebridge Financial, Inc. 6.375% Junior Subordinated Notes due 2064",
    "NYSE",
  ],
  ["CRBG", "Corebridge Financial, Inc.", "NYSE"],
  ["CSM", "ProShares Large Cap Core Plus", "BATS"],
  ["DIS", "The Walt Disney Company", "NYSE"],
  [
    "ELIL",
    "Direxion Shares ETF Trust Direxion Daily LLY Bull 2X ETF",
    "NASDAQ",
  ],
  ["F", "Ford Motor Company", "NYSE"],
  ["F.PRB", "Ford Motor Company 6.20% Notes due June 1, 2059", "NYSE"],
  ["GM", "General Motors Company Common Stock", "NASDAQ"],
  ["GOOGL", "Alphabet Inc. Class A Common Stock", "NASDAQ"],
  ["GOOP", "Kurv Yield Premium Strategy Google (GOOGL) ETF", "BATS"],
  ["HD", "Home Depot, Inc.", "NYSE"],
  ["HIG", "The Hartford Insurance Group, Inc.", "NYSE"],
  ["HP", "Helmerich & Payne, Inc.", "NYSE"],
  ["HPQ", "HP Inc.", "NYSE"],
  ["JPM", "JPMorgan Chase & Co.", "NYSE"],
  ["KO", "Coca-Cola Company", "NYSE"],
  ["KOD", "Kodiak Sciences Inc Common Stock", "NASDAQ"],
  ["LLY", "Eli Lilly & Co.", "NYSE"],
  ["MCD", "McDonald's Corporation", "NYSE"],
  ["META", "Meta Platforms, Inc. Class A Common Stock", "NASDAQ"],
  ["MLP", "Maui Land & Pineapple Co.", "NYSE"],
  ["MSFT", "Microsoft Corporation Common Stock", "NASDAQ"],
  ["NSC", "Norfolk Southern Corp.", "NYSE"],
  ["ORA", "Ormat Technologies, Inc.", "NYSE"],
  ["PLTA", "ProShares Ultra PLTR", "ARCA"],
  ["PLTR", "Palantir Technologies Inc. Class A Common Stock", "NASDAQ"],
  ["SB", "Safe Bulkers, Inc.", "NYSE"],
  ["SB.PRC", "SAFE BULKERS, INC. 8.00%  SER C", "NYSE"],
  ["SCCO", "Southern Copper Corporation", "NYSE"],
  ["SCHD", "Schwab US Dividend Equity ETF", "ARCA"],
  ["SCHW", "The Charles Schwab Corporation", "NYSE"],
  ["SMSI", "Smith Micro Software, Inc. Common Stock", "NASDAQ"],
  ["SO", "The Southern Company", "NYSE"],
  ["SPAI", "Safe Pro Group Inc. Common Stock", "NASDAQ"],
  ["STHH", "STMicroelectronics NV ADRhedged", "ARCA"],
  ["STM", "STMicroelectronics N.V.", "NYSE"],
  ["T", "AT&T Inc.", "NYSE"],
  [
    "TM",
    "Toyota Motor Corporation American Depositary Shares (Each representing ten Ordinary Shares)",
    "NYSE",
  ],
  ["TMUS", "T-Mobile US, Inc. Common Stock", "NASDAQ"],
  ["TSM", "Taiwan Semiconductor Manufacturing Company Ltd.", "NYSE"],
  ["TTD", "The Trade Desk, Inc. Class A Common Stock", "NASDAQ"],
  ["UNH", "UNITEDHEALTH GROUP INCORPORATED (Delaware)", "NYSE"],
  ["USB", "U.S. Bancorp", "NYSE"],
  [
    "USB.PRH",
    "US Bancorp Depositary Shares (1/1,000 Interest in Ser. B Non-Cum. Prptl. Prfrd. Stock)",
    "NYSE",
  ],
  ["VNT", "Vontier Corporation", "NYSE"],
  ["VOO", "Vanguard S&P 500 ETF", "ARCA"],
  ["XOM", "ExxonMobil Holdings Corporation", "NYSE"],
];

const listStocks = createDirectory(
  async () =>
    await Promise.resolve(
      LISTED.map(([symbol, name, exchange]) => ({ exchange, name, symbol }))
    )
);

const search = async (text: string) => {
  const found = searchStocks(await listStocks(), text);
  return found.map(({ symbol }) => symbol);
};

describe("searchStocks", () => {
  test.each([
    // The symbol itself, then the whole name, then names that start with it as whole words.
    ["hp", ["HP", "HPQ"]],
    ["coca-cola", ["KO", "CCEP", "COKE"]],
    // First words, then a symbol that starts with it, then a name that starts with it.
    ["air", ["APD", "AIRS"]],
    ["eli", ["LLY", "ELIL"]],
    ["ap", ["APD", "AAPL", "ARCC", "MLP", "CSM"]],
    // A name that starts with it, then whole words later, then the start of a later word,
    // then inside a word.
    ["micro", ["MSFT", "AMD", "SMSI", "STM", "STHH"]],
    ["motor", ["F", "TM", "GM", "F.PRB"]],
    ["soft", ["SMSI", "MSFT"]],
    // A company whose name fits at all comes before a fund whose name fits better.
    ["schwab", ["SCHW", "SCHD"]],
    // But a symbol that starts with the text keeps its place, companies first.
    ["vo", ["VOO", "VNT"]],
    ["sch", ["SCHW", "SCHD"]],
    // Known by another name than the listed one.
    ["google", ["GOOGL", "GOOP"]],
    ["facebook", ["META"]],
    ["tsmc", ["TSM"]],
    ["taiwan semi", ["TSM"]],
  ])("orders the matches for %p", async (text, expected) => {
    expect(await search(text)).toEqual(expected);
  });

  test.each([
    // A fund by its exchange alone, by "ETF" alone, and by its brand alone.
    ["stmicro", ["STM", "STHH"]],
    ["jpmorgan", ["JPM", "BBAG"]],
    ["cap", ["ARCC", "CSM"]],
    // A preferred share by its symbol alone; notes, debentures and warrants by name.
    ["safe", ["SB", "SPAI", "SB.PRC"]],
    ["corebridge", ["CRBG", "CRBD"]],
    ["american", ["AHR", "TM", "AFGB"]],
    // A partnership's common units are the company.
    ["alliance", ["ARLP", "AENTW"]],
  ])("puts the company first for %p", async (text, expected) => {
    expect(await search(text)).toEqual(expected);
  });

  test.each([
    ["  Coca  Cola ", ["KO", "CCEP", "COKE"]],
    ["cocacola", ["KO", "CCEP", "COKE"]],
    ["mcdonalds", ["MCD"]],
    ["McDonald’s", ["MCD"]],
    ["brk.b", ["BRK.B"]],
    ["BRK B", ["BRK.B"]],
    // Text with several words is not looked for across two words of a name: "Ormat Technologies".
    ["at&t", ["T"]],
    ["att", ["T"]],
    // Nor is it the start of a word once its spaces are gone: "Microsoft".
    ["m&i", []],
    ["jp morgan", ["JPM", "BBAG"]],
    ["us bancorp", ["USB", "USB.PRH"]],
    ["u.s. bancorp", ["USB", "USB.PRH"]],
    ["tmobile", ["TMUS"]],
    ["exxon mobil", ["XOM"]],
    ["united health", ["UNH"]],
  ])("finds %p however it is spaced", async (text, expected) => {
    expect(await search(text)).toEqual(expected);
  });

  test.each([
    ["walt disney", ["DIS"]],
    ["the walt disney", ["DIS"]],
    // Only names that say "The".
    ["the t", ["TTD"]],
    ["the southern", ["SO"]],
    ["southern", ["SCCO", "SO", "NSC"]],
    // Listed as "Home Depot": nothing is called "The Home Depot", so it is tried without.
    ["the home depot", ["HD"]],
  ])("takes a leading 'the' as typed for %p", async (text, expected) => {
    expect(await search(text)).toEqual(expected);
  });

  test("lists every stock for no text, and none for punctuation alone", async () => {
    expect(await search("  ")).toHaveLength(LISTED.length);
    expect(await search("...")).toEqual([]);
  });
});
