import { useEffect, useId, useMemo, useSyncExternalStore } from "react";

import { client } from "./client";

/*
 * Prices as they are traded, over the API's socket. They are kept apart from the answers of
 * `snapshotsQuery` and laid over them by whoever shows both: written into those, every trade
 * would put off the next time all prices are asked for.
 *
 * The provider streams few stocks at once, for everyone together. So a page asks for the ones
 * that can be seen, and for others as they come into view: over the same connection, where each
 * request takes the place of the one before it. A stock over the provider's limit, or with the
 * stream down, is left at the price from `snapshotsQuery`.
 */

export interface LivePrice {
  price: number;
  /** When it was traded, epoch ms. */
  time: number;
}

/** The most the API takes in one subscription. */
const MOST_SYMBOLS = 100;
/** Rows that only scroll by are never asked for: the list has to rest for this long. */
const REST_MS = 200;
/** Trades can come many times a second. This is how often the page is drawn for them. */
const DRAW_MS = 500;
const FIRST_RETRY_MS = 1000;
const LAST_RETRY_MS = 30_000;

const NO_PRICES: ReadonlyMap<string, LivePrice> = new Map();

type Socket = ReturnType<typeof client.api.market.subscribe>;

const closeSocket = (socket: Socket) => {
  // Closing one that is still connecting is logged as an error by browsers.
  if (socket.ws.readyState === WebSocket.CONNECTING) {
    socket.on("open", () => {
      socket.close();
    });
  } else {
    socket.close();
  }
};

/**
 * One connection for as long as it is not stopped, whatever symbols it follows. It is made with
 * the first of them, made again by itself, and let go while the page is out of sight.
 */
const watchPrices = (
  onPrices: (prices: ReadonlyMap<string, LivePrice>) => void
) => {
  let wanted: readonly string[] = [];
  let socket: Socket | undefined;
  let attempt = 0;
  let restTimer: number | undefined;
  let retryTimer: number | undefined;
  let drawTimer: number | undefined;
  let heard = new Map<string, LivePrice>();

  const ask = () => {
    if (socket?.ws.readyState === WebSocket.OPEN) {
      socket.send({
        symbols: wanted.slice(0, MOST_SYMBOLS),
        type: "subscribe",
      });
    }
  };

  const draw = () => {
    drawTimer = undefined;
    onPrices(heard);
    heard = new Map();
  };

  const disconnect = () => {
    window.clearTimeout(retryTimer);
    retryTimer = undefined;
    attempt = 0;
    const last = socket;
    socket = undefined;
    if (last) {
      closeSocket(last);
    }
  };

  const connect = () => {
    retryTimer = undefined;
    const current = client.api.market.subscribe();
    socket = current;
    current.on("open", () => {
      // While the list has yet to rest, `follow` is about to ask.
      if (socket === current && restTimer === undefined) {
        ask();
      }
    });
    current.subscribe(({ data }) => {
      if (socket !== current) {
        return;
      }
      if (data.type === "subscribed") {
        attempt = 0;
      } else if (data.type === "trades") {
        for (const { price, symbol, time } of data.trades) {
          if (time >= (heard.get(symbol)?.time ?? 0)) {
            heard.set(symbol, { price, time });
          }
        }
        drawTimer ??= window.setTimeout(draw, DRAW_MS);
      }
    });
    // A connection that could not be made ends here too.
    current.on("close", () => {
      if (socket !== current) {
        return;
      }
      socket = undefined;
      if (wanted.length === 0) {
        return;
      }
      const wait = Math.min(LAST_RETRY_MS, FIRST_RETRY_MS * 2 ** attempt);
      attempt += 1;
      retryTimer = window.setTimeout(connect, wait * (0.5 + Math.random() / 2));
    });
  };

  const connectIfNeeded = () => {
    if (
      wanted.length > 0 &&
      !socket &&
      retryTimer === undefined &&
      document.visibilityState === "visible"
    ) {
      connect();
    }
  };

  const onVisibility = () => {
    if (document.visibilityState === "visible") {
      connectIfNeeded();
    } else {
      disconnect();
    }
  };

  document.addEventListener("visibilitychange", onVisibility);
  return {
    /** Takes the place of the symbols from before. The first ones go first. */
    follow: (symbols: readonly string[]) => {
      wanted = symbols;
      connectIfNeeded();
      window.clearTimeout(restTimer);
      restTimer = window.setTimeout(() => {
        restTimer = undefined;
        ask();
      }, REST_MS);
    },
    stop: () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearTimeout(restTimer);
      window.clearTimeout(drawTimer);
      disconnect();
    },
  };
};

/** The last trade of every stock ever followed. It outlives the page: a price never goes back. */
let lastPrices = NO_PRICES;
const listeners = new Set<() => void>();

const remember = (heard: ReadonlyMap<string, LivePrice>) => {
  const next = new Map(lastPrices);
  for (const [symbol, price] of heard) {
    // They can come out of order, also from one drawing to the next.
    if (price.time >= (next.get(symbol)?.time ?? 0)) {
      next.set(symbol, price);
    }
  }
  lastPrices = next;
  for (const listener of listeners) {
    listener();
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getPrices = () => lastPrices;

/** What each part of the page follows. One connection is for all of them. */
const followed = new Map<string, readonly string[]>();
let watch: ReturnType<typeof watchPrices> | undefined;

const update = () => {
  if (followed.size === 0) {
    watch?.stop();
    watch = undefined;
    return;
  }
  watch ??= watchPrices(remember);
  watch.follow([...new Set([...followed.values()].flat())]);
};

/** Follows the symbols, which may change at any time. */
const useFollowed = (symbols: readonly string[]) => {
  const id = useId();

  useEffect(() => {
    followed.set(id, symbols);
    update();
  }, [id, symbols]);

  useEffect(
    () => () => {
      followed.delete(id);
      update();
    },
    [id]
  );
};

/**
 * Follows the symbols. Returns the last trade heard of each one, also of those that are no longer
 * followed.
 */
export const useLivePrices = (symbols: readonly string[]) => {
  useFollowed(symbols);
  return useSyncExternalStore(subscribe, getPrices);
};

const NO_SYMBOLS: readonly string[] = [];

/** The last trade heard of one stock, whoever follows it. */
export const useLastTrade = (symbol: string) =>
  useSyncExternalStore(subscribe, () => lastPrices.get(symbol));

/** The last trade heard of one stock, which is only followed when it says so. */
export const useLivePrice = (symbol: string, isFollowed: boolean) => {
  useFollowed(
    useMemo(() => (isFollowed ? [symbol] : NO_SYMBOLS), [isFollowed, symbol])
  );
  return useLastTrade(symbol);
};
