import { Elysia, t, ValidationError } from "elysia";

import { tags } from "../../openapi/tags";
import { RANGES } from "../../providers/contract";
import type { MarketDataProvider } from "../../providers/contract";
import { toStock } from "../directory";
import type { ListStocks } from "../directory";
import { providerFailures, withProviderFailures } from "../provider-failures";
import {
  marketModels,
  StreamCommandSchema,
  StreamEventSchema,
  symbolList,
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

export const market = (
  provider: MarketDataProvider,
  listStocks: ListStocks
) => {
  const relay = createRelay(provider);

  return new Elysia({ name: "market", tags: [tags.market.name] })
    .use(providerFailures)
    .model(marketModels)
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
          stocks: matches.slice(offset, offset + limit).map(toStock),
          total: matches.length,
        };
      },
      {
        query: t.Object({
          q: t.Optional(
            t.String({ description: "Text to find in symbols and names." })
          ),
          symbols: t.Optional(symbolList(200)),
          limit: t.Optional(t.Integer({ minimum: 1, maximum: 200 })),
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
        // Enough for every stock of every category at once.
        query: t.Object({ symbols: symbolList(200) }),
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
      "/history",
      async ({ query: { range, symbols } }) => ({
        range,
        stocks: await provider.getHistory(
          [...new Set(symbols.split(","))],
          range
        ),
      }),
      {
        query: t.Object({
          symbols: symbolList(200),
          range: t.UnionEnum(RANGES, {
            description: "1D is the latest trading session.",
          }),
        }),
        response: withProviderFailures("History"),
        detail: {
          operationId: "getHistory",
          summary: "Price history",
          description:
            "Bars for charts, in regular trading hours, up to about 15 minutes ago. The longer the range, the longer each bar. Symbols without bars are left out.",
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
          symbols: t.Optional(symbolList(200)),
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
    });
};
