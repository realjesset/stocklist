import type { Trade, TradeStream, TradeStreamHandlers } from "../contract";
import { ProviderError } from "../error";
import { readCredentials } from "./credentials";
import { streamError, streamFrame, streamSuccess, streamTrade } from "./schema";
import { setsPrice } from "./trades";

const STREAM_URL = "wss://stream.data.alpaca.markets/v2/iex";

const MAX_RETRY_MS = 30_000;
const PING_MS = 30_000;

/** Wrong key, and a feed the plan does not include. Trying again cannot help. */
const FATAL = new Set([402, 409]);
/** One subscribe request was turned down. The connection and its subscriptions stand. */
const REQUEST_REJECTED = new Set([400, 405]);

export const openTradeStream = ({
  onStatus,
  onTrades,
}: TradeStreamHandlers): TradeStream => {
  let wanted: ReadonlySet<string> = new Set();
  let subscribed: ReadonlySet<string> = new Set();
  let socket: WebSocket | undefined;
  let authenticated = false;
  let stopped = false;
  let attempt = 0;
  let retryTimer: Timer | undefined;
  let pingTimer: Timer | undefined;

  const stop = () => {
    stopped = true;
    clearTimeout(retryTimer);
    clearInterval(pingTimer);
    socket?.close();
  };

  const syncSymbols = () => {
    if (!authenticated) {
      return;
    }
    const removed = [...subscribed].filter((symbol) => !wanted.has(symbol));
    const added = [...wanted].filter((symbol) => !subscribed.has(symbol));
    // Removals first, so that a swap at the plan's symbol limit fits.
    if (removed.length > 0) {
      socket?.send(JSON.stringify({ action: "unsubscribe", trades: removed }));
    }
    if (added.length > 0) {
      socket?.send(JSON.stringify({ action: "subscribe", trades: added }));
    }
    subscribed = wanted;
  };

  const handleControl = (message: unknown) => {
    if (streamSuccess.Check(message) && message.msg === "authenticated") {
      authenticated = true;
      attempt = 0;
      syncSymbols();
      onStatus("live");
    } else if (streamError.Check(message)) {
      const text = `Alpaca stream error ${message.code}: ${message.msg}`;
      console.error(text);
      if (FATAL.has(message.code)) {
        stop();
        onStatus("failed", text);
      } else if (REQUEST_REJECTED.has(message.code)) {
        onStatus("live", text);
      } else {
        // Includes 406: the one connection the plan allows is taken, often by the
        // process this one replaced. `close` schedules the next try.
        socket?.close();
      }
    }
  };

  const connect = () => {
    let credentials;
    try {
      credentials = readCredentials();
    } catch (error) {
      stopped = true;
      onStatus(
        "failed",
        error instanceof ProviderError ? error.message : String(error)
      );
      return;
    }
    const { keyId, secretKey } = credentials;
    const current = new WebSocket(STREAM_URL);
    socket = current;

    current.addEventListener("open", () => {
      current.send(
        JSON.stringify({ action: "auth", key: keyId, secret: secretKey })
      );
      // On a quiet feed a dead connection looks like a slow market. Writing to it makes
      // the network notice and close it.
      pingTimer = setInterval(() => {
        current.ping();
      }, PING_MS);
    });

    current.addEventListener("message", ({ data }) => {
      if (stopped) {
        return;
      }
      const frame: unknown = JSON.parse(String(data));
      if (!streamFrame.Check(frame)) {
        console.error("Alpaca sent an unexpected stream frame", frame);
        return;
      }
      const trades: Trade[] = [];
      for (const message of frame) {
        if (!streamTrade.Check(message)) {
          handleControl(message);
        } else if (setsPrice(message)) {
          trades.push({
            symbol: message.S,
            price: message.p,
            size: message.s,
            time: Date.parse(message.t),
          });
        }
      }
      if (trades.length > 0) {
        onTrades(trades);
      }
    });

    // A failed connection attempt ends here too, after its `error` event.
    current.addEventListener("close", () => {
      clearInterval(pingTimer);
      authenticated = false;
      subscribed = new Set();
      if (stopped) {
        return;
      }
      const ceiling = Math.min(MAX_RETRY_MS, 1000 * 2 ** attempt);
      attempt += 1;
      onStatus("reconnecting");
      retryTimer = setTimeout(connect, ceiling * (0.5 + Math.random() / 2));
    });
  };

  onStatus("connecting");
  connect();

  return {
    close: stop,
    setSymbols: (symbols) => {
      wanted = new Set(symbols);
      syncSymbols();
    },
  };
};
