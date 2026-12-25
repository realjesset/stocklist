import { useSyncExternalStore } from "react";

import { isSymbol } from "@/lib/stocks/symbol";

/*
 * What the person picked while getting started, kept in localStorage so that it is still there
 * after a reload and can be read before the first render. Every tap is saved as it is made.
 *
 * Anything that asks the API for these symbols reads them here: `getWatchlist().symbols` and
 * `subscribeWatchlist` outside React, `useWatchlist` inside it. The API's provider streams 30
 * live at once, for everyone together. The store never drops a symbol because the catalogue does
 * not list it: a failed answer would otherwise delete picks.
 */

export interface Watchlist {
  /** Ids of the chosen categories, in the order chosen. */
  readonly categories: readonly string[];
  /** Getting started was finished or skipped at some point. */
  readonly done: boolean;
  /** Newest first. `inOrder` is how they are shown. */
  readonly symbols: readonly string[];
}

// The version is in the key: another shape gets another key, and leaves this one alone.
const STORAGE_KEY = "stocklist-watchlist:v1";

/** What one request to the API takes. */
const MOST_SYMBOLS = 200;

const EMPTY: Watchlist = { categories: [], done: false, symbols: [] };

const strings = (value: unknown, isValid: (item: string) => boolean) =>
  Array.isArray(value)
    ? [
        ...new Set(
          value.filter(
            (item): item is string => typeof item === "string" && isValid(item)
          )
        ),
      ]
    : [];

/** Keeps whatever is valid. Anything else counts as nothing saved. */
const parse = (raw: string | null): Watchlist => {
  try {
    const value: unknown = JSON.parse(raw ?? "null");
    if (typeof value !== "object" || value === null) {
      return EMPTY;
    }
    const fields = new Map<string, unknown>(Object.entries(value));
    return {
      categories: strings(fields.get("categories"), (id) => id !== ""),
      done: fields.get("done") === true,
      symbols: strings(fields.get("symbols"), isSymbol),
    };
  } catch {
    return EMPTY;
  }
};

/** What is saved: null for nothing, and `known` again when storage cannot be read. */
const readRaw = (known: string | null) => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return known;
  }
};

/** What storage is known to hold. It changes only with a read or a write that worked. */
let raw = readRaw(null);
let state = parse(raw);
const listeners = new Set<() => void>();

const setState = (next: Watchlist) => {
  state = next;
  for (const listener of listeners) {
    listener();
  }
};

const save = (next: Watchlist) => {
  try {
    const written = JSON.stringify(next);
    localStorage.setItem(STORAGE_KEY, written);
    raw = written;
  } catch {
    // Blocked or full: the watchlist lasts for this visit only.
  }
  setState(next);
};

/** The array from before when nothing in it changed, so that readers can compare by identity. */
const keep = (before: readonly string[], next: readonly string[]) =>
  before.length === next.length &&
  before.every((item, index) => item === next[index])
    ? before
    : next;

/** Takes over what another tab saved. */
const refresh = () => {
  const next = readRaw(raw);
  if (next === raw) {
    return;
  }
  raw = next;
  const read = parse(next);
  setState({
    categories: keep(state.categories, read.categories),
    done: read.done,
    symbols: keep(state.symbols, read.symbols),
  });
};

window.addEventListener("storage", ({ key }) => {
  // The key is null when all of storage was cleared.
  if (key === STORAGE_KEY || key === null) {
    refresh();
  }
});
// A page that was frozen in the background gets no storage events for that time.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    refresh();
  }
});
window.addEventListener("pageshow", ({ persisted }) => {
  if (persisted) {
    refresh();
  }
});

/** The same object until something changes. An array in it is only replaced if its content is. */
export const getWatchlist = () => state;

/** Calls `listener` after every change, in this tab or in another. */
export const subscribeWatchlist = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useWatchlist = () =>
  useSyncExternalStore(subscribeWatchlist, getWatchlist);

/** From A to Z: the order of the list, of the requests for it, and of the pages in the drawer. */
export const inOrder = (symbols: readonly string[]) => symbols.toSorted();

export const toggleCategory = (id: string) => {
  // On top of what another tab may have saved a moment ago.
  refresh();
  const { categories } = state;
  save({
    ...state,
    categories: categories.includes(id)
      ? categories.filter((held) => held !== id)
      : [...categories, id],
  });
};

/** No more can be put on it. */
export const isFull = (symbols: readonly string[]) =>
  symbols.length >= MOST_SYMBOLS;

/** Puts symbols on the watchlist, one after the other, each at its place. Not once it is full. */
export const putSymbols = (
  places: readonly { at: number; symbol: string }[]
) => {
  refresh();
  let { symbols } = state;
  for (const { at, symbol } of places) {
    if (!symbols.includes(symbol) && !isFull(symbols)) {
      symbols = symbols.toSpliced(at, 0, symbol);
    }
  }
  if (symbols !== state.symbols) {
    save({ ...state, symbols });
  }
};

/** Takes the symbol off the watchlist. Returns where it was, or -1 if it was not on it. */
export const removeSymbol = (symbol: string) => {
  refresh();
  const { symbols } = state;
  const at = symbols.indexOf(symbol);
  if (at !== -1) {
    save({ ...state, symbols: symbols.toSpliced(at, 1) });
  }
  return at;
};

/** Puts the symbol first, or takes it off. Returns whether it is on the watchlist now. */
export const toggleSymbol = (symbol: string) => {
  if (removeSymbol(symbol) === -1) {
    putSymbols([{ at: 0, symbol }]);
  }
  return state.symbols.includes(symbol);
};

/** Finished or skipped: either way, what was picked stays. */
export const finishWatchlist = () => {
  refresh();
  if (!state.done) {
    save({ ...state, done: true });
  }
};
