import type { CategoryId, CategoryMembers, CategoryPlugin } from "../contract";
import { fetchJson } from "../fetch-json";
import * as schema from "./schema";

const BASE_URL = "https://tickerinside.com";

/** The ETF whose holdings stand for each category. */
const FUNDS: Record<CategoryId, string> = {
  ai: "aiq",
  chips: "smh",
  "tech-giants": "xlk",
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

const getMembers = async (category: CategoryId): Promise<CategoryMembers> => {
  const url = new URL(`/api/v1/fund/${FUNDS[category]}.json`, BASE_URL);
  const fund = await fetchJson(schema.fund, url, {
    provider: "TickerInside",
    // They ask programs to name themselves.
    headers: { "User-Agent": "market-data-relay/1.0" },
  });
  return {
    // By weight here, as the file does not always list them that way.
    symbols: Object.entries(fund.holdings)
      .toSorted(([, a], [, b]) => b - a)
      .map(([symbol]) => symbol),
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
