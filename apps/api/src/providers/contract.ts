import { t } from "elysia";

/*
 * What the rest of the API knows about market data and categories. A provider plugin translates
 * its own wire format into these shapes; nothing outside its folder sees anything else.
 * Times are epoch milliseconds: Eden turns ISO strings on a socket into Date objects.
 */

export const StockSchema = t.Object({
  symbol: t.String({ examples: ["AAPL"] }),
  name: t.String({ examples: ["Apple Inc. Common Stock"] }),
  exchange: t.String({ examples: ["NASDAQ"] }),
});
export type Stock = typeof StockSchema.static;

export const SnapshotSchema = t.Object({
  symbol: t.String({ examples: ["AAPL"] }),
  price: t.Number({ description: "Price of the last trade, in USD." }),
  time: t.Number({ description: "When that trade happened, epoch ms." }),
  previousClose: t.Nullable(
    t.Number({
      description:
        "Split-adjusted close of the session before the last trade's. Null when unknown.",
    })
  ),
});
export type Snapshot = typeof SnapshotSchema.static;

export const TradeSchema = t.Object({
  symbol: t.String(),
  price: t.Number(),
  size: t.Number(),
  time: t.Number({ description: "When the trade happened, epoch ms." }),
});
export type Trade = typeof TradeSchema.static;

export const ArticleSchema = t.Object({
  id: t.String(),
  headline: t.String(),
  summary: t.String(),
  source: t.String(),
  url: t.Nullable(t.String()),
  symbols: t.Array(t.String()),
  publishedAt: t.Number({ description: "Epoch ms." }),
  updatedAt: t.Number({ description: "Epoch ms." }),
});
export type Article = typeof ArticleSchema.static;

export interface NewsQuery {
  /** From `NewsPage.nextCursor`. Opaque: only the provider that made it can read it. */
  cursor?: string;
  limit: number;
  /** Empty means news about anything. */
  symbols: readonly string[];
}

export interface NewsPage {
  articles: Article[];
  nextCursor: string | null;
}

export const StreamStatusSchema = t.Union([
  t.Literal("connecting"),
  t.Literal("live"),
  t.Literal("reconnecting"),
  /** The provider refused us for good, such as a wrong key. It will not be retried. */
  t.Literal("failed"),
]);
export type StreamStatus = typeof StreamStatusSchema.static;

export interface TradeStreamHandlers {
  onStatus: (status: StreamStatus, message?: string) => void;
  onTrades: (trades: Trade[]) => void;
}

export interface TradeStream {
  close: () => void;
  /** Replaces the full set of symbols the stream delivers trades for. */
  setSymbols: (symbols: ReadonlySet<string>) => void;
}

export interface MarketDataProvider {
  getNews: (query: NewsQuery) => Promise<NewsPage>;
  /** Leaves out symbols the provider has no trade for. */
  getSnapshots: (symbols: readonly string[]) => Promise<Snapshot[]>;
  /** Every stock the provider can price. */
  listStocks: () => Promise<Stock[]>;
  /** How many symbols one trade stream may carry. */
  maxLiveSymbols: number;
  /** Opens a stream that reconnects by itself until it is closed or fails for good. */
  openTradeStream: (handlers: TradeStreamHandlers) => TradeStream;
}

/** Builds a provider. Must not throw over missing keys: the first call reports those. */
export type MarketDataPlugin = () => MarketDataProvider;

/**
 * The categories people choose from, in the order they are shown. They belong to the app and
 * not to a provider, so that a choice someone made outlives a change of provider.
 */
export const CATEGORIES = [
  { id: "ai", name: "AI" },
  { id: "chips", name: "Chips" },
  { id: "tech-giants", name: "Tech giants" },
  { id: "cybersecurity", name: "Cybersecurity" },
  { id: "healthcare", name: "Healthcare" },
  { id: "biotech", name: "Biotech" },
  { id: "finance", name: "Banks and finance" },
  { id: "everyday-brands", name: "Everyday brands" },
  { id: "dividends", name: "Dividends" },
  { id: "electric-cars", name: "Electric and self-driving cars" },
  { id: "gaming", name: "Gaming" },
  { id: "defense", name: "Space and defense" },
] as const;
export type CategoryId = (typeof CATEGORIES)[number]["id"];

/** Where a category's stocks come from. The page has to credit it with a link. */
export const CategorySourceSchema = t.Object({
  name: t.String({ examples: ["TickerInside"] }),
  url: t.String(),
  asOf: t.String({
    description:
      "The date of the holdings the stocks are taken from, as YYYY-MM-DD. It can be months back.",
    examples: ["2026-12-21"],
  }),
});

export interface CategoryMembers {
  source: typeof CategorySourceSchema.static;
  /**
   * Most important first, each once. Share classes are written with a dot, as in BRK.B. May
   * hold symbols the market data provider does not know.
   */
  symbols: string[];
}

export interface CategoryProvider {
  getMembers: (category: CategoryId) => Promise<CategoryMembers>;
}

/** Builds a provider. Must not throw over missing keys: the first call reports those. */
export type CategoryPlugin = () => CategoryProvider;
