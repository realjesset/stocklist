import type { TSchema } from "@sinclair/typebox";
import type { TypeCheck } from "@sinclair/typebox/compiler";

import type { NewsPage, NewsQuery, Snapshot, Stock } from "../contract";
import { fetchJson } from "../fetch-json";
import { readCredentials } from "./credentials";
import * as schema from "./schema";

// Paper keys only work on the paper host. Market data has one host for both kinds.
export const TRADING_URL = "https://paper-api.alpaca.markets";
const DATA_URL = "https://data.alpaca.markets";

export const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const NEWS_LOOKBACK_DAYS = 7;
// Long enough to reach the previous session across a holiday weekend.
const CLOSE_LOOKBACK_DAYS = 10;

export const get = async <T extends TSchema>(
  shape: TypeCheck<T>,
  base: string,
  path: string,
  params: Record<string, string>
) => {
  const { keyId, secretKey } = readCredentials();
  const url = new URL(path, base);
  url.search = new URLSearchParams(params).toString();
  return await fetchJson(shape, url, {
    provider: "Alpaca",
    headers: { "APCA-API-KEY-ID": keyId, "APCA-API-SECRET-KEY": secretKey },
  });
};

const newYorkDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York",
});
/** The trading day a moment belongs to, as YYYY-MM-DD. */
const tradingDay = (time: string) => newYorkDate.format(new Date(time));

export const daysAgo = (days: number) =>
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

/** The newest moment the free plan has consolidated prices for. */
export const consolidatedUntil = () => Date.now() - 16 * MINUTE_MS;

interface BarsQuery {
  /** Epoch ms. */
  end: number;
  /** A date, or a time in ISO format. */
  start: string;
  timeframe: string;
}

/**
 * Bars per symbol, oldest first. They come from the consolidated feed because IEX alone misses
 * the closing auction. The free plan allows that feed up to 15 minutes ago.
 */
export const readBars = async (
  symbols: readonly string[],
  { end, start, timeframe }: BarsQuery
) => {
  const query = {
    symbols: symbols.join(","),
    timeframe,
    adjustment: "split",
    feed: "sip",
    start,
    end: new Date(end).toISOString(),
    limit: "10000",
  };
  const read: Record<string, schema.AlpacaBar[]> = {};
  // A page may be cut short of the limit, and what it lacks are a symbol's newest bars.
  const readFrom = async (pageToken?: string): Promise<void> => {
    const page = await get(schema.bars, DATA_URL, "/v2/stocks/bars", {
      ...query,
      ...(pageToken !== undefined && { page_token: pageToken }),
    });
    for (const [symbol, bars] of Object.entries(page.bars ?? {})) {
      (read[symbol] ??= []).push(...bars);
    }
    if (page.next_page_token !== null) {
      await readFrom(page.next_page_token);
    }
  };
  await readFrom();
  return read;
};

export const getSnapshots = async (
  symbols: readonly string[]
): Promise<Snapshot[]> => {
  const [snapshots, closes] = await Promise.all([
    get(schema.snapshots, DATA_URL, "/v2/stocks/snapshots", {
      symbols: symbols.join(","),
      feed: "iex",
    }),
    readBars(symbols, {
      end: consolidatedUntil(),
      start: daysAgo(CLOSE_LOOKBACK_DAYS),
      timeframe: "1Day",
    }),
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

/**
 * Alpaca files a company's news under one share class only. These are the other classes, each
 * with the one to ask for. The articles that come back are tagged with both.
 */
const NEWS_SYMBOLS: Partial<Record<string, string>> = {
  "BRK.B": "BRK.A",
  FOXA: "FOX",
  GOOGL: "GOOG",
  "HEI.A": "HEI",
  "LEN.B": "LEN",
  UAA: "UA",
};
const OTHER_CLASS = new Map(
  Object.entries(NEWS_SYMBOLS).map(([other, filed]) => [filed, other] as const)
);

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
      url: article.url ?? null,
      symbols: article.symbols.flatMap((symbol) => {
        const other = OTHER_CLASS.get(symbol);
        return other === undefined ? [symbol] : [symbol, other];
      }),
      publishedAt: Date.parse(article.created_at),
      updatedAt: Date.parse(article.updated_at),
    })),
    nextCursor: page.next_page_token,
  };
};
