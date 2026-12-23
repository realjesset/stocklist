import { t } from "elysia";

import {
  ArticleSchema,
  RANGES,
  SnapshotSchema,
  StockHistorySchema,
  StockSchema,
  StreamStatusSchema,
  TradeSchema,
} from "../../providers/contract";

const SYMBOL = "[A-Z0-9][A-Z0-9./-]{0,14}";

/** Comma-separated symbols, at most `most`. */
export const symbolList = (most: number) =>
  t.String({
    pattern: `^${SYMBOL}(,${SYMBOL}){0,${most - 1}}$`,
    description: `Comma-separated symbols, at most ${most}.`,
    examples: ["AAPL,MSFT"],
  });

export const marketModels = {
  StockPage: t.Object({
    stocks: t.Array(StockSchema),
    total: t.Number({ description: "Matches before `limit` and `offset`." }),
  }),
  Snapshots: t.Array(SnapshotSchema),
  History: t.Object({
    range: t.UnionEnum(RANGES),
    stocks: t.Array(StockHistorySchema),
  }),
  NewsPage: t.Object({
    articles: t.Array(ArticleSchema),
    nextCursor: t.Nullable(t.String()),
  }),
};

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
