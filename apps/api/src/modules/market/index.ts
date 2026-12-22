import { Elysia, t, ValidationError } from "elysia";

import { tags } from "../../openapi/tags";
import type { MarketDataProvider } from "../../providers/contract";
import { ProviderError } from "../../providers/error";
import { createDirectory } from "./directory";
import {
  marketModels,
  StreamCommandSchema,
  StreamEventSchema,
  SymbolListSchema,
  withProviderFailures,
} from "./model";
import { createRelay } from "./relay";
import { searchStocks } from "./search";

class ForeignOriginError extends Error {
  readonly status = 403;

  constructor() {
    super("Origin not allowed");
    this.name = "ForeignOriginError";
  }
}

/** Browsers let any page open a socket to localhost, so only our own origin may. */
const isForeignOrigin = ({ headers }: Request) => {
  const origin = headers.get("origin");
  return (
    origin !== null &&
    (!URL.canParse(origin) || new URL(origin).host !== headers.get("host"))
  );
};

export const market = (provider: MarketDataProvider) => {
  const relay = createRelay(provider);
  const listStocks = createDirectory(async () => await provider.listStocks());

  return (
    new Elysia({ name: "market", tags: [tags.market.name] })
      .model(marketModels)
      // By class: Elysia's own `code` would be the `code` of our error here.
      .onError(({ error, status }) =>
        error instanceof ProviderError
          ? status(error.httpStatus, {
              code: error.code,
              message: error.message,
            })
          : undefined
      )
      .get(
        "/stocks",
        async ({ query: { limit = 20, offset = 0, q, symbols } }) => {
          const all = await listStocks();
          const picked =
            symbols === undefined ? null : new Set(symbols.split(","));
          const candidates = picked
            ? all.filter(({ symbol }) => picked.has(symbol))
            : all;
          const matches = searchStocks(candidates, q ?? "");
          return {
            stocks: matches.slice(offset, offset + limit),
            total: matches.length,
          };
        },
        {
          query: t.Object({
            q: t.Optional(
              t.String({ description: "Text to find in symbols and names." })
            ),
            symbols: t.Optional(SymbolListSchema),
            limit: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
            offset: t.Optional(t.Integer({ minimum: 0 })),
          }),
          response: withProviderFailures("StockPage"),
          detail: {
            operationId: "listStocks",
            summary: "List or search stocks",
            description:
              "US stocks and ETFs, filtered by text or by symbol. Served from a list kept in memory, which can be behind the provider's.",
          },
        }
      )
      .get(
        "/snapshots",
        async ({ query }) =>
          await provider.getSnapshots([...new Set(query.symbols.split(","))]),
        {
          query: t.Object({ symbols: SymbolListSchema }),
          response: withProviderFailures("Snapshots"),
          detail: {
            operationId: "getSnapshots",
            summary: "Current prices",
            description:
              "Last price and previous close per symbol. Symbols without a price are left out.",
          },
        }
      )
      .get(
        "/news",
        async ({ query: { cursor, limit = 20, symbols } }) =>
          await provider.getNews({
            cursor,
            limit,
            symbols: symbols?.split(",") ?? [],
          }),
        {
          query: t.Object({
            symbols: t.Optional(SymbolListSchema),
            limit: t.Optional(t.Integer({ minimum: 1, maximum: 50 })),
            cursor: t.Optional(
              t.String({ description: "`nextCursor` of the page before." })
            ),
          }),
          response: withProviderFailures("NewsPage"),
          detail: {
            operationId: "getNews",
            summary: "Latest news",
            description: "Headlines from the past week, newest first.",
          },
        }
      )
      .ws("/market", {
        body: StreamCommandSchema,
        response: StreamEventSchema,
        beforeHandle: ({ request }) => {
          if (isForeignOrigin(request)) {
            throw new ForeignOriginError();
          }
        },
        // Without this, the handler for the routes above would swallow a bad command.
        error: ({ error }) => ({
          type: "error" as const,
          message:
            error instanceof ValidationError
              ? (error.all[0]?.summary ?? "Invalid command")
              : "Could not handle the command",
        }),
        open: (ws) => {
          relay.join(ws.id, (event) => {
            ws.send(event);
          });
        },
        message: (ws, { symbols }) => {
          relay.subscribe(ws.id, symbols);
        },
        close: (ws) => {
          relay.leave(ws.id);
        },
      })
  );
};
