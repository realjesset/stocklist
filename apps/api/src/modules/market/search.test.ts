import { describe, expect, test } from "bun:test";

import { createDirectory } from "../directory";
import { searchStocks } from "./search";

/** Listed names and exchanges as Alpaca sends them. */
const LISTED: [symbol: string, name: string, exchange: string][] = [
  ["AAPL", "Apple Inc. Common Stock", "NASDAQ"],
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
  ["ATTO", "Attovia Therapeutics, Inc. Common Stock", "NASDAQ"],
  ["BA", "Boeing Company", "NYSE"],
  [
    "BA.PRA",
    "The Boeing Company Depositary Shares, each representing a 1/20th interest in a share of 6.00% Series A Mandatory Convertible Preferred Stock, par value $1.00",
    "NYSE",
  ],
  ["BBAG", "JPMorgan BetaBuilders U.S. Aggregate Bond ETF", "BATS"],
  [
    "BBD",
    "Banco Bradesco S.A. American Depositary Shares (Each representing one Preferred Shares)",
    "NYSE",
  ],
  [
    "BBDO",
    "Banco Bradesco S.A. American Depositary Shares (Each representing one  Common Share, no par value)",
    "NYSE",
  ],
  ["BRK.B", "BERKSHIRE HATHAWAY Class B", "NYSE"],
  ["CCEP", "Coca-Cola Europacific Partners plc Ordinary Shares", "NASDAQ"],
  ["COKE", "Coca-Cola Consolidated, Inc. Common Stock", "NASDAQ"],
  ["COPA", "Themes Copper Miners ETF", "NASDAQ"],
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
  ["FUSB", "First US Bancshares, Inc. Common Stock", "NASDAQ"],
  [
    "GJS",
    "Synthetic Fixed-Income Securities STRATS 2006-2 Goldman Sachs Group",
    "NYSE",
  ],
  ["GM", "General Motors Company Common Stock", "NASDAQ"],
  ["GOOGL", "Alphabet Inc. Class A Common Stock", "NASDAQ"],
  ["GOOP", "Kurv Yield Premium Strategy Google (GOOGL) ETF", "BATS"],
  ["GS", "Goldman Sachs Group Inc.", "NYSE"],
  ["HD", "Home Depot, Inc.", "NYSE"],
  ["HP", "Helmerich & Payne, Inc.", "NYSE"],
  ["HPQ", "HP Inc.", "NYSE"],
  ["JPM", "JPMorgan Chase & Co.", "NYSE"],
  ["KO", "Coca-Cola Company", "NYSE"],
  ["KOF", "Coca-Cola FEMSA, S.A.B DE C.V", "NYSE"],
  ["LLY", "Eli Lilly & Co.", "NYSE"],
  ["MCD", "McDonald's Corporation", "NYSE"],
  ["META", "Meta Platforms, Inc. Class A Common Stock", "NASDAQ"],
  ["MLP", "Maui Land & Pineapple Co.", "NYSE"],
  ["MSFT", "Microsoft Corporation Common Stock", "NASDAQ"],
  ["NSC", "Norfolk Southern Corp.", "NYSE"],
  ["ORA", "Ormat Technologies, Inc.", "NYSE"],
  ["PFBC", "Preferred Bank Common Stock", "NASDAQ"],
  ["PLAY", "Dave & Buster's Entertainment, Inc. Common Stock", "NASDAQ"],
  ["SB", "Safe Bulkers, Inc.", "NYSE"],
  ["SB.PRC", "SAFE BULKERS, INC. 8.00%  SER C", "NYSE"],
  ["SCCO", "Southern Copper Corporation", "NYSE"],
  ["SCHD", "Schwab US Dividend Equity ETF", "ARCA"],
  ["SCHW", "The Charles Schwab Corporation", "NYSE"],
  ["SMSI", "Smith Micro Software, Inc. Common Stock", "NASDAQ"],
  ["SO", "The Southern Company", "NYSE"],
  ["SPAI", "Safe Pro Group Inc. Common Stock", "NASDAQ"],
  ["SPGI", "S&P Global Inc.", "NYSE"],
  ["SPOT", "Spotify Technology S.A.", "NYSE"],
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
    ["coca-cola", ["KO", "CCEP", "COKE", "KOF"]],
    // First words, then a symbol that starts with it, then a name that starts with it.
    ["air", ["APD", "AIRS"]],
    ["eli", ["LLY", "ELIL"]],
    ["ap", ["APD", "AAPL", "ARCC", "ATTO", "MLP", "CSM"]],
    // A name that starts with it, then whole words later, then the start of a later word,
    // then inside a word.
    ["micro", ["MSFT", "AMD", "SMSI", "STM", "STHH"]],
    ["motor", ["F", "TM", "GM", "F.PRB"]],
    ["soft", ["SMSI", "MSFT"]],
    // A company whose name has it at the start of a word comes before a fund whose name fits
    // better.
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
    ["american", ["AHR", "BBD", "BBDO", "TM", "AFGB"]],
    // A partnership's common units are the company.
    ["alliance", ["ARLP", "AENTW"]],
    // So are depositary shares that stand for preferred shares, and a bank called Preferred.
    ["bradesco", ["BBD", "BBDO"]],
    ["bank", ["PFBC"]],
    // A certificate on a company's debt is not the company.
    ["sachs", ["GS", "GJS"]],
  ])("puts the company first for %p", async (text, expected) => {
    expect(await search(text)).toEqual(expected);
  });

  test.each([
    ["  Coca  Cola ", ["KO", "CCEP", "COKE", "KOF"]],
    ["cocacola", ["KO", "CCEP", "COKE", "KOF"]],
    ["mcdonalds", ["MCD"]],
    ["McDonald’s", ["MCD"]],
    ["busters", ["PLAY"]],
    ["brk.b", ["BRK.B"]],
    ["BRK B", ["BRK.B"]],
    // A class of shares with its dot or without. A preferred share keeps it.
    ["brkb", ["BRK.B"]],
    ["fp", []],
    // Text with several words is not looked for across two words of a name: "Ormat Technologies".
    ["at&t", ["T", "ATTO"]],
    ["att", ["T", "ATTO"]],
    // Letters that each stand alone are not the start of one word: "Spotify" and "Microsoft".
    ["s&p", ["SPGI", "VOO"]],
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
    // The last word is not whole yet, with the spacing of the name or another.
    ["us banc", ["USB", "FUSB", "USB.PRH"]],
    ["cocacol", ["CCEP", "COKE", "KO", "KOF"]],
    ["exxon mobi", ["XOM"]],
    ["united healt", ["UNH"]],
    ["tmobil", ["TMUS"]],
    ["jp morga", ["JPM", "BBAG"]],
    // Letters that each stand alone, past the first word of the name.
    ["h.p. i", ["HPQ"]],
    ["the boein", ["BA", "BA.PRA"]],
  ])("finds %p before it is typed out", async (text, expected) => {
    expect(await search(text)).toEqual(expected);
  });

  test.each([
    ["us bancorp", "u", "USB"],
    ["cocacola", "c", "KO"],
    ["exxon mobil", "e", "XOM"],
    ["united health", "u", "UNH"],
    ["tmobile", "t", "TMUS"],
    ["jp morgan chase", "j", "JPM"],
    // "j.p." and "j.p. m" are letters that each stand alone.
    ["j.p. morgan", "j.p. mo", "JPM"],
    ["the boeing company", "the b", "BA"],
    ["the home depot", "the h", "HD"],
  ])(
    "finds %p at every letter typed from %p on",
    async (text, from, symbol) => {
      const typed = Array.from(
        { length: text.length - from.length + 1 },
        (_, more) => text.slice(0, from.length + more)
      );
      const missed = await Promise.all(
        typed.map(async (part) => {
          const found = await search(part);
          return found.includes(symbol) ? [] : [part];
        })
      );
      expect(missed.flat()).toEqual([]);
    }
  );

  test.each([
    ["walt disney", ["DIS"]],
    ["the walt disney", ["DIS"]],
    // A company that says "The" comes first, and then what the text finds without it.
    ["the southern", ["SO", "SCCO", "NSC"]],
    ["southern", ["SCCO", "SO", "NSC"]],
    // Listed as "Home Depot" and "Boeing Company".
    ["the home depot", ["HD"]],
    ["the boeing", ["BA", "BA.PRA"]],
    // What only the text as it was typed finds comes last.
    ["the mes c", ["COPA"]],
  ])("takes a leading 'the' as said or not for %p", async (text, expected) => {
    expect(await search(text)).toEqual(expected);
  });

  test("answers 'the t' with The Trade Desk, then as it answers 't'", async () => {
    const found = await search("the t");
    const without = await search("t");
    expect(found.slice(0, 2)).toEqual(["TTD", "T"]);
    expect(found.slice(1)).toEqual(
      without.filter((symbol) => symbol !== "TTD")
    );
  });

  test("orders every way of fitting 'micro' as the table of places does", async () => {
    // One stock for each place, best first. ARCA lists funds.
    const placed: [symbol: string, name: string, exchange: string][] = [
      ["MICRO", "Zenith Corp.", "NYSE"],
      ["CA", "Micro Inc.", "NYSE"],
      ["OA", "Micro", "ARCA"],
      ["CB", "Micro Focus plc", "NYSE"],
      ["MICROX", "Yonder Corp.", "NYSE"],
      ["MICROY", "Yonder", "ARCA"],
      ["CC", "Microsoft Corporation", "NYSE"],
      ["CD", "Mi-Crotech, Inc.", "NYSE"],
      ["CE", "Advanced Micro Devices, Inc.", "NYSE"],
      ["CF", "Applied Microsystems Corp.", "NYSE"],
      ["OB", "Micro Focus", "ARCA"],
      ["OC", "Microsoft", "ARCA"],
      ["OD", "Mi-Crotech", "ARCA"],
      ["OE", "Advanced Micro Devices", "ARCA"],
      ["OF", "Applied Microsystems", "ARCA"],
      ["CG", "Supermicro Inc.", "NYSE"],
      ["OG", "Supermicro", "ARCA"],
    ];
    const list = createDirectory(
      async () =>
        await Promise.resolve(
          placed.map(([symbol, name, exchange]) => ({ exchange, name, symbol }))
        )
    );
    const found = searchStocks(await list(), "micro");
    expect(found.map(({ symbol }) => symbol)).toEqual(
      placed.map(([symbol]) => symbol)
    );
  });

  test("lists every stock for no text, and none for punctuation alone", async () => {
    expect(await search("  ")).toHaveLength(LISTED.length);
    expect(await search("...")).toEqual([]);
  });
});
