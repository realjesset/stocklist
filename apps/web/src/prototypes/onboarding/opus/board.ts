import { CATEGORIES, collect } from "../data";
import type { CollectedStock, Stock } from "../data";

/*
 * The board: a fixed set of places for stocks. A kept stock never leaves its place; every
 * other place is filled again from the chosen categories whenever those change.
 */

export interface Place {
  /** Which filling put the stock here. 0 when nothing has changed here since the page opened. */
  filling: number;
  /** Name of the category that the stock came from. Null for an empty place. */
  from: string | null;
  id: number;
  stock: Stock | null;
}

export interface Board {
  /** Category ids, the latest first, so that its stocks lead the board. */
  chosen: readonly string[];
  filling: number;
  /** Symbols, the latest first. */
  kept: readonly string[];
  /** What the last action led to, for screen readers. */
  news: string;
  places: readonly Place[];
  /** Symbols shown since the categories last changed. */
  seen: readonly string[];
}

export type BoardAction =
  | { type: "category"; id: string }
  | { type: "keep"; symbol: string }
  | { type: "others" };

/** One category fills it exactly, and it divides into 2, 3 and 4 columns. */
const SMALLEST = 12;
/** Places that stay free for suggestions however many stocks are kept. */
const FREE = 6;
const GROWS_BY = 4;

const emptyPlace = (id: number): Place => ({
  filling: 0,
  from: null,
  id,
  stock: null,
});

export const EMPTY_BOARD: Board = {
  chosen: [],
  filling: 0,
  kept: [],
  news: "",
  places: Array.from({ length: SMALLEST }, (_, id) => emptyPlace(id)),
  seen: [],
};

export const countStocks = (count: number) =>
  count === 1 ? "1 stock" : `${count} stocks`;

const nameOf = (id: string | undefined) =>
  CATEGORIES.find((category) => category.id === id)?.name ?? null;

/** Everything in the chosen categories that is not kept yet. */
const suggestions = ({ chosen, kept }: Board): CollectedStock[] =>
  collect(
    chosen.flatMap(
      (id) => CATEGORIES.find((category) => category.id === id) ?? []
    ),
    Number.POSITIVE_INFINITY
  ).filter(({ symbol }) => !kept.includes(symbol));

const isKept = ({ kept }: Board, { stock }: Place) =>
  stock !== null && kept.includes(stock.symbol);

/** The places there should be: enough to leave some free, and never fewer than are in use. */
const resize = (board: Board): Place[] => {
  const lastKept = Math.max(
    ...board.places.map((place) => (isKept(board, place) ? place.id + 1 : 0))
  );
  const needed = Math.max(SMALLEST, board.kept.length + FREE, lastKept);
  const length = Math.ceil(needed / GROWS_BY) * GROWS_BY;
  return Array.from({ length }, (_, id) => board.places[id] ?? emptyPlace(id));
};

/** Puts the first of `stocks` in the free places, in order. Kept ones are not touched. */
const fill = (board: Board, stocks: readonly CollectedStock[]): Board => {
  const queue = [...stocks];
  const filling = board.filling + 1;
  const places = resize(board).map((place): Place => {
    if (isKept(board, place)) {
      return place;
    }
    const next = queue.shift();
    if (next?.symbol === place.stock?.symbol) {
      return place;
    }
    return next === undefined
      ? { ...emptyPlace(place.id), filling }
      : {
          filling,
          from: nameOf(next.categories[0]),
          id: place.id,
          stock: next,
        };
  });
  const shown = places.flatMap(({ stock }) => stock?.symbol ?? []);

  return {
    ...board,
    filling,
    news: `${countStocks(shown.length)} on the board, ${board.kept.length} kept.`,
    places,
    seen: [...new Set([...board.seen, ...shown])],
  };
};

const toggleCategory = (board: Board, id: string): Board => {
  const chosen = board.chosen.includes(id)
    ? board.chosen.filter((one) => one !== id)
    : [id, ...board.chosen];
  const next = { ...board, chosen, seen: [] };
  return fill(next, suggestions(next));
};

const toggleKept = (board: Board, symbol: string): Board => {
  const kept = board.kept.includes(symbol)
    ? board.kept.filter((one) => one !== symbol)
    : [symbol, ...board.kept];
  return {
    ...board,
    kept,
    news: `${countStocks(kept.length)} on your watchlist.`,
  };
};

/** Swaps what is not kept for stocks not seen yet, and starts again once all have been. */
const showOthers = (board: Board): Board => {
  const all = suggestions(board);
  const unseen = all.filter(({ symbol }) => !board.seen.includes(symbol));
  return unseen.length === 0
    ? fill({ ...board, seen: [] }, all)
    : fill(board, [
        ...unseen,
        ...all.filter(({ symbol }) => board.seen.includes(symbol)),
      ]);
};

/** Whether the chosen categories have stocks that are not on the board. */
export const hasOthers = (board: Board) => {
  const shown = new Set(board.places.map(({ stock }) => stock?.symbol));
  return suggestions(board).some(({ symbol }) => !shown.has(symbol));
};

export const boardReducer = (board: Board, action: BoardAction): Board => {
  if (action.type === "category") {
    return toggleCategory(board, action.id);
  }
  if (action.type === "keep") {
    return toggleKept(board, action.symbol);
  }
  return showOthers(board);
};
