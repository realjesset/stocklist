import { useSyncExternalStore } from "react";

import {
  getWatchlist,
  putSymbols,
  removeSymbol,
  subscribeWatchlist,
} from "@/lib/watchlist/store";

/*
 * What was swiped off the watchlist a moment ago, and can still come back. It is kept apart from
 * the page: that is another one once the last stock is gone.
 */

export interface Removed {
  /** Where it was among the symbols. */
  at: number;
  name: string;
  symbol: string;
}

/** How long there is to take it back, from the last one on. */
const KEPT_MS = 5000;

const NONE: readonly Removed[] = [];

let removed = NONE;
let timer: number | undefined;
const listeners = new Set<() => void>();

const setRemoved = (next: readonly Removed[]) => {
  removed = next;
  for (const listener of listeners) {
    listener();
  }
};

// One that is back on the watchlist, however it got there, is nothing to undo any more.
subscribeWatchlist(() => {
  const { symbols } = getWatchlist();
  const gone = removed.filter(({ symbol }) => !symbols.includes(symbol));
  if (gone.length < removed.length) {
    setRemoved(gone);
  }
});

/** Until `forgetLater`, there is no hurry. */
export const holdRemoved = () => {
  window.clearTimeout(timer);
};

export const forgetLater = () => {
  holdRemoved();
  timer = window.setTimeout(() => {
    setRemoved(NONE);
  }, KEPT_MS);
};

export const removeStock = ({ name, symbol }: Omit<Removed, "at">) => {
  const at = removeSymbol(symbol);
  if (at !== -1) {
    setRemoved([...removed, { at, name, symbol }]);
    forgetLater();
  }
};

/** Puts them back where they were. What there is no room for any more stays removed. */
export const takeBack = () => {
  // The last one first: where each was is from before the next was gone.
  putSymbols(removed.toReversed());
  forgetLater();
};

export const getRemoved = () => removed;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** What was removed, in words. Blank for nothing. */
export const sayRemoved = (some: readonly Removed[]) => {
  const [first] = some;
  return first ? `${some.length === 1 ? first.name : some.length} removed` : "";
};

export const useRemoved = () => useSyncExternalStore(subscribe, getRemoved);
