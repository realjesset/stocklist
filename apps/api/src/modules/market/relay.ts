import type {
  MarketDataProvider,
  StreamStatus,
  Trade,
  TradeStream,
} from "../../providers/contract";
import type { StreamEvent } from "./model";

interface Client {
  send: (event: StreamEvent) => void;
  symbols: ReadonlySet<string>;
}

// A page reload drops the last client for a moment. Providers allow few connections and are
// slow to free one, so the upstream stream outlives its clients by this much.
const LINGER_MS = 5000;

/**
 * Shares one provider stream between all connected clients and passes each trade straight on
 * to the clients that asked for its symbol. Holds subscriptions, never prices.
 */
export const createRelay = (provider: MarketDataProvider) => {
  const clients = new Map<string, Client>();
  let live: ReadonlySet<string> = new Set();
  let stream: TradeStream | undefined;
  let status: { message?: string; status: StreamStatus } = {
    status: "connecting",
  };
  let lingerTimer: Timer | undefined;

  const onTrades = (trades: Trade[]) => {
    const relayedAt = Date.now();
    for (const { send, symbols } of clients.values()) {
      const own = trades.filter(({ symbol }) => symbols.has(symbol));
      if (own.length > 0) {
        send({ type: "trades", trades: own, relayedAt });
      }
    }
  };

  const onStatus = (next: StreamStatus, message?: string) => {
    status = { status: next, ...(message !== undefined && { message }) };
    for (const { send } of clients.values()) {
      send({ type: "status", ...status });
    }
  };

  const announce = ({ send, symbols }: Client) => {
    send({
      type: "subscribed",
      live: [...symbols].filter((symbol) => live.has(symbol)),
      notLive: [...symbols].filter((symbol) => !live.has(symbol)),
    });
  };

  /** Points the provider stream at what the clients want now. */
  const sync = () => {
    clearTimeout(lingerTimer);
    const wanted = new Set(
      [...clients.values()].flatMap(({ symbols }) => [...symbols])
    );
    if (wanted.size === 0) {
      lingerTimer = setTimeout(() => {
        stream?.close();
        stream = undefined;
        live = new Set();
        status = { status: "connecting" };
      }, LINGER_MS);
      return;
    }
    // Symbols that are live already keep their place when the limit is reached.
    const kept = [...live].filter((symbol) => wanted.has(symbol));
    live = new Set(
      [...new Set([...kept, ...wanted])].slice(0, provider.maxLiveSymbols)
    );
    stream ??= provider.openTradeStream({ onStatus, onTrades });
    stream.setSymbols(live);
  };

  return {
    join: (id: string, send: Client["send"]) => {
      clients.set(id, { send, symbols: new Set() });
    },
    leave: (id: string) => {
      clients.delete(id);
      sync();
      // The symbols it gave up may have made room for someone else's.
      for (const client of clients.values()) {
        announce(client);
      }
    },
    subscribe: (id: string, symbols: readonly string[]) => {
      const client = clients.get(id);
      if (!client) {
        return;
      }
      client.symbols = new Set(symbols);
      sync();
      client.send({ type: "status", ...status });
      for (const each of clients.values()) {
        announce(each);
      }
    },
  };
};
