import type { CategoryId, CategoryMembers, CategoryPlugin } from "../contract";
import { ProviderError } from "../error";
import { fetchJson } from "../fetch-json";
import * as schema from "./schema";

const BASE_URL = "https://tickerinside.com";

/** The ETF whose holdings stand for each category. */
const FUNDS: Record<CategoryId, string> = {
  ai: "aiq",
  chips: "smh",
  "tech-giants": "igm",
  cybersecurity: "cibr",
  healthcare: "xlv",
  biotech: "ibb",
  finance: "xlf",
  "everyday-brands": "xlp",
  dividends: "schd",
  "electric-cars": "driv",
  gaming: "hero",
  defense: "ita",
};

/** Stocks people look for in another category than the one whose fund holds them. */
const MOVES: readonly {
  symbol: string;
  from: CategoryId;
  to: CategoryId;
  /** Where it goes in the new list, from 0. Its old weight says nothing there. */
  place: number;
}[] = [{ symbol: "AMZN", from: "ai", to: "tech-giants", place: 4 }];

const applyMoves = (category: CategoryId, held: readonly string[]) => {
  const moves = MOVES.filter(
    ({ from, to }) => from === category || to === category
  );
  // Also taken out of the list it moves to, in case that fund buys it one day.
  const symbols = held.filter(
    (symbol) => !moves.some((move) => move.symbol === symbol)
  );
  for (const { symbol, to, place } of moves) {
    if (to === category) {
      symbols.splice(place, 0, symbol);
    }
  }
  return symbols;
};

const getMembers = async (category: CategoryId): Promise<CategoryMembers> => {
  const url = new URL(`/api/v1/fund/${FUNDS[category]}.json`, BASE_URL);
  const fund = await fetchJson(schema.fund, url, {
    provider: "TickerInside",
    // They ask programs to name themselves.
    headers: { "User-Agent": "market-data-relay/1.0" },
  });
  const abroad = new Set(fund.abroad);
  // The file is not always in order of weight. A weight of zero is a position the fund has
  // closed, and one below zero is not a stock it owns.
  const symbols = Object.entries(fund.holdings)
    .filter(([symbol, weight]) => weight > 0 && !abroad.has(symbol))
    .toSorted(([, a], [, b]) => b - a)
    .map(([symbol]) => symbol);
  if (symbols.length === 0) {
    throw new ProviderError(
      "unavailable",
      `TickerInside sent no holdings in ${url.pathname}.`
    );
  }
  return {
    symbols: applyMoves(category, symbols),
    source: {
      name: "TickerInside",
      url: fund.page_url ?? url.href,
      asOf: fund.holdings_as_of,
    },
  };
};

/**
 * Categories from the holdings of theme and sector ETFs, as TickerInside publishes them under
 * CC BY 4.0. Needs no key. The files change once a night.
 */
export const tickerinside: CategoryPlugin = () => ({ getMembers });
