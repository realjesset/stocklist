import { describe, expect, test } from "bun:test";

import { toSearchable } from "./search-words";

const isCompany = (symbol: string, name: string, exchange: string) =>
  toSearchable({ exchange, name, symbol }, name).isCompany;

/** Listed names and exchanges as Alpaca sends them. */
describe("toSearchable", () => {
  test.each([
    ["JPM", "JPMorgan Chase & Co.", "NYSE"],
    ["AAPL", "Apple Inc. Common Stock", "NASDAQ"],
    // One letter after the dot is a class of the company's shares.
    ["BRK.B", "BERKSHIRE HATHAWAY Class B", "NYSE"],
    // A partnership's shares are its common units.
    [
      "ARLP",
      "Alliance Resource Partners, L.P. Common Units representing Limited Partners Interests",
      "NASDAQ",
    ],
    // What an American depositary share stands for does not count.
    [
      "BBD",
      "Banco Bradesco S.A. American Depositary Shares (Each representing one Preferred Shares)",
      "NYSE",
    ],
    [
      "AMX",
      "America Movil S.A.B de C.V American Depositary Shares (each representing the right to receive twenty (20) Series B Shares)",
      "NYSE",
    ],
    [
      "RLX",
      "RLX Technology Inc. American Depositary Shares, each representing the right to receive one (1) Class A ordinary share",
      "NYSE",
    ],
    // Nor does the first word of a name.
    ["PFBC", "Preferred Bank Common Stock", "NASDAQ"],
  ])("takes %p for a company", (symbol, name, exchange) => {
    expect(isCompany(symbol, name, exchange)).toBe(true);
  });

  test.each([
    // By its exchange alone, and by its symbol alone.
    ["STHH", "STMicroelectronics NV ADRhedged", "ARCA"],
    ["ALL.PRH", "The Allstate Corporation", "NYSE"],
    // By one word of its name alone.
    ["AADR", "AdvisorShares Dorsey Wright ADR ETF", "NASDAQ"],
    ["ATMP", "iPath Select MLP ETN", "BATS"],
    ["ACP", "abrdn Income Credit Strategies Fund", "NYSE"],
    ["HEEM", "iShares Currency Hedged MSCI Emerging Markets", "BATS"],
    ["BIB", "ProShares Trust ProShares Ultra Nasdaq Biotechnology", "NASDAQ"],
    [
      "EAI",
      "Entergy Arkansas, LLC First Mortgage Bonds, 4.875% Series due September 1, 2066",
      "NYSE",
    ],
    [
      "AFGB",
      "American Financial Group, Inc. 5.875% Subordinated Debentures due 2059",
      "NYSE",
    ],
    ["ADAMG", "Adamas Trust, Inc. 9.125% Senior Notes Due 2030", "NASDAQ"],
    [
      "LILAP",
      "Liberty Latin America Ltd. 9.0% Fixed Rate Cumulative Perpetual Redeemable Series A Preference Shares",
      "NASDAQ",
    ],
    [
      "ADAMM",
      "Adamas Trust, Inc. 7.875% Series E Fixed-to-Floating Rate Cumulative Redeemable Preferred Stock",
      "NASDAQ",
    ],
    ["AACPR", "Apogee Acquisition Corp Rights", "NASDAQ"],
    [
      "GJS",
      "Synthetic Fixed-Income Securities STRATS 2006-2 Goldman Sachs Group",
      "NYSE",
    ],
    ["AACPW", "Apogee Acquisition Corp Warrant", "NASDAQ"],
    ["AACPU", "Apogee Acquisition Corp Units", "NASDAQ"],
  ])("takes %p for another security", (symbol, name, exchange) => {
    expect(isCompany(symbol, name, exchange)).toBe(false);
  });
});
