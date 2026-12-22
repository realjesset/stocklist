import { t } from "elysia";

import {
  ArticleSchema,
  SnapshotSchema,
  StockSchema,
  StreamStatusSchema,
  TradeSchema,
} from "../../providers/contract";

const SYMBOL = "[A-Z0-9][A-Z0-9./-]{0,14}";

/** Comma-separated symbols, at most 100. */
export const SymbolListSchema = t.String({
  pattern: `^${SYMBOL}(,${SYMBOL}){0,99}$`,
  description: "Comma-separated symbols, at most 100.",
  examples: ["AAPL,MSFT"],
});

export const marketModels = {
  StockPage: t.Object({
    stocks: t.Array(StockSchema),
    total: t.Number({ description: "Matches before `limit` and `offset`." }),
  }),
  Snapshots: t.Array(SnapshotSchema),
  NewsPage: t.Object({
    articles: t.Array(ArticleSchema),
    nextCursor: t.Nullable(t.String()),
  }),
  ProviderFailure: t.Object({
    code: t.String({ examples: ["rate_limited"] }),
    message: t.String(),
  }),
};

/**
 * The responses of a route that calls the provider. Spreading a shared constant into each
 * route instead would lose these statuses from the types the web app reads.
 */
export const withProviderFailures = <const Ok extends string>(ok: Ok) =>
  ({
    200: ok,
    400: "ProviderFailure",
    429: "ProviderFailure",
    502: "ProviderFailure",
    503: "ProviderFailure",
  }) as const;

export const StreamCommandSchema = t.Object({
  type: t.Literal("subscribe"),
  /** Replaces the symbols this connection had before. */
  symbols: t.Array(t.String({ pattern: `^${SYMBOL}$` }), { maxItems: 100 }),
});

export const StreamEventSchema = t.Union([
  t.Object({
    type: t.Literal("subscribed"),
    live: t.Array(t.String()),
    /** Asked for, but over the provider's limit. These get no trades. */
    notLive: t.Array(t.String()),
  }),
  t.Object({
    type: t.Literal("status"),
    status: StreamStatusSchema,
    message: t.Optional(t.String()),
  }),
  t.Object({
    type: t.Literal("trades"),
    trades: t.Array(TradeSchema),
    /** When this API passed the trades on, epoch ms. Splits up the latency. */
    relayedAt: t.Number(),
  }),
  /** The last command was not understood. Earlier subscriptions stand. */
  t.Object({ type: t.Literal("error"), message: t.String() }),
]);
export type StreamEvent = typeof StreamEventSchema.static;
