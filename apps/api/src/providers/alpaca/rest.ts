import type { TSchema } from "@sinclair/typebox";
import type { TypeCheck } from "@sinclair/typebox/compiler";

import type { NewsPage, NewsQuery, Snapshot, Stock } from "../contract";
import { ProviderError } from "../error";
import type { ProviderErrorCode } from "../error";
import { readCredentials } from "./credentials";
import * as schema from "./schema";

// Paper keys only work on the paper host. Market data has one host for both kinds.
const TRADING_URL = "https://paper-api.alpaca.markets";
const DATA_URL = "https://data.alpaca.markets";

const TIMEOUT_MS = 15_000;
const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const NEWS_LOOKBACK_DAYS = 7;
// Long enough to reach the previous session across a holiday weekend.
const CLOSE_LOOKBACK_DAYS = 10;

const errorCode = (status: number): ProviderErrorCode => {
  switch (status) {
    case 400:
    case 422: {
      return "invalid_request";
    }
    case 401:
    case 403: {
      return "unauthorized";
    }
    case 429: {
      return "rate_limited";
    }
    default: {
      return "unavailable";
    }
  }
};

const EXPLANATIONS: Record<ProviderErrorCode, string> = {
  not_configured: "Alpaca has no API key",
  unauthorized: "Alpaca refused the API key, or its plan does not include this",
  rate_limited: "Alpaca's request limit is used up. Try again in a minute",
  invalid_request: "Alpaca did not accept the request. Check the symbols",
  unavailable: "Alpaca is having problems",
};

const get = async <T extends TSchema>(
  shape: TypeCheck<T>,
  base: string,
  path: string,
  params: Record<string, string>
) => {
  const { keyId, secretKey } = readCredentials();
  const url = new URL(path, base);
  url.search = new URLSearchParams(params).toString();

  let response: Response;
  let text: string;
  try {
    response = await fetch(url, {
      headers: { "APCA-API-KEY-ID": keyId, "APCA-API-SECRET-KEY": secretKey },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    text = await response.text();
  } catch (error) {
    throw new ProviderError(
      "unavailable",
      `Could not reach Alpaca for ${path}.`,
      { cause: error }
    );
  }
  if (!response.ok) {
    const code = errorCode(response.status);
    console.error(`Alpaca ${response.status} ${path}: ${text.slice(0, 500)}`);
    throw new ProviderError(code, `${EXPLANATIONS[code]} (${path})`);
  }

  const body: unknown = JSON.parse(text);
  if (!shape.Check(body)) {
    const problem = shape.Errors(body).First();
    throw new ProviderError(
      "unavailable",
      `Alpaca sent an unexpected ${path}: ${problem?.path ?? ""} ${problem?.message ?? ""}`
    );
  }
  return body;
};

const newYorkDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York",
});
/** The trading day a moment belongs to, as YYYY-MM-DD. */
const tradingDay = (time: string) => newYorkDate.format(new Date(time));

const daysAgo = (days: number) =>
  new Date(Date.now() - days * DAY_MS).toISOString().slice(0, 10);

export const listStocks = async (): Promise<Stock[]> => {
  const assets = await get(schema.assets, TRADING_URL, "/v2/assets", {
    status: "active",
    asset_class: "us_equity",
  });
  return (
    assets
      // Pricing these takes a broker subscription.
      .filter(({ exchange }) => exchange !== "OTC")
      .map(({ exchange, name, symbol }) => ({ exchange, name, symbol }))
  );
};

/**
 * Daily closes per symbol, oldest first. They come from the consolidated feed because IEX
 * alone misses the closing auction. The free plan allows that feed up to 15 minutes ago.
 */
const getDailyCloses = async (symbols: readonly string[]) => {
  const { bars } = await get(schema.bars, DATA_URL, "/v2/stocks/bars", {
    symbols: symbols.join(","),
    timeframe: "1Day",
    adjustment: "split",
    feed: "sip",
    start: daysAgo(CLOSE_LOOKBACK_DAYS),
    end: new Date(Date.now() - 16 * MINUTE_MS).toISOString(),
    limit: "10000",
  });
  return bars ?? {};
};

export const getSnapshots = async (
  symbols: readonly string[]
): Promise<Snapshot[]> => {
  const [snapshots, closes] = await Promise.all([
    get(schema.snapshots, DATA_URL, "/v2/stocks/snapshots", {
      symbols: symbols.join(","),
      feed: "iex",
    }),
    getDailyCloses(symbols),
  ]);

  return symbols.flatMap((symbol) => {
    const trade = snapshots[symbol]?.latestTrade;
    if (!trade) {
      return [];
    }
    // Not the snapshot's own `prevDailyBar`: before the open that is two sessions back.
    const day = tradingDay(trade.t);
    const previous = closes[symbol]?.findLast((bar) => tradingDay(bar.t) < day);
    return [
      {
        symbol,
        price: trade.p,
        time: Date.parse(trade.t),
        previousClose: previous?.c ?? null,
      },
    ];
  });
};

/** Alpaca files a company's news under one share class only. These are the other classes. */
const NEWS_SYMBOLS: Partial<Record<string, string>> = {
  "BRK.B": "BRK.A",
  FOXA: "FOX",
  GOOGL: "GOOG",
  "HEI.A": "HEI",
  "LEN.B": "LEN",
  UAA: "UA",
};

export const getNews = async ({
  cursor,
  limit,
  symbols,
}: NewsQuery): Promise<NewsPage> => {
  const filed = new Set(
    symbols.map((symbol) => NEWS_SYMBOLS[symbol] ?? symbol)
  );
  const page = await get(schema.news, DATA_URL, "/v1beta1/news", {
    // Without a start, Alpaca only looks at today.
    start: daysAgo(NEWS_LOOKBACK_DAYS),
    sort: "desc",
    limit: String(limit),
    include_content: "false",
    ...(filed.size > 0 && { symbols: [...filed].join(",") }),
    ...(cursor !== undefined && { page_token: cursor }),
  });
  return {
    articles: page.news.map((article) => ({
      id: `alpaca:${article.id}`,
      headline: article.headline,
      summary: article.summary,
      source: article.source,
      url: article.url ?? "",
      symbols: article.symbols,
      publishedAt: Date.parse(article.created_at),
      updatedAt: Date.parse(article.updated_at),
    })),
    nextCursor: page.next_page_token,
  };
};
