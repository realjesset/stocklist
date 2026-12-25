import { NO_CHANGE, changeIn } from "@/features/stock/figures";
import type { Holding } from "@/features/stock/stocks";
import type { Range, Snapshot } from "@/lib/api/queries";
import { meanOf, priceOf, shownOf } from "@/lib/stocks/figures";
import type { Move } from "@/lib/stocks/figures";

import type { Floating, Held } from "./float";

/*
 * What the scene shows of the stocks: every change over one and the same range, whichever block
 * of bars came first, and what is written and read out about them.
 */

export interface Picture extends Held {
  /**
   * Some changes are still on their way, or the bars they are counted from could not be fetched:
   * the average is of the others only.
   */
  partial: boolean;
  range: Range;
}

/**
 * The picture after news of the stocks. While another range loads, the whole one from before
 * stays as it was, until every stock has its change over the new one or cannot get it: never
 * some of each. The same object for as long as nothing in it changes.
 */
export const pictureOf = (
  before: Picture | undefined,
  range: Range,
  stocks: readonly Holding[]
): Picture => {
  const floating = stocks.map((stock): Floating => ({
    change: changeIn(stock, range),
    symbol: stock.symbol,
  }));
  const loading = floating.some(({ change }) => change === undefined);
  // A day is counted from the prices: bars that failed take nothing from it.
  const partial =
    loading || (range !== "1D" && stocks.some(({ failed }) => failed));
  const sameStocks =
    before?.floating.length === floating.length &&
    before.floating.every(
      ({ symbol }, index) => symbol === floating[index]?.symbol
    );
  if (before && sameStocks) {
    const waits = before.range !== range && loading && !before.partial;
    const same =
      before.range === range &&
      before.partial === partial &&
      before.floating.every(
        ({ change }, index) => change === floating[index]?.change
      );
    if (waits || same) {
      return before;
    }
  }
  return {
    // Null once all of them are in and none is known, and undefined until then.
    average:
      meanOf(floating.flatMap(({ change }) => change ?? [])) ??
      (loading ? undefined : null),
    floating,
    partial,
    range,
  };
};

const whole = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
  signDisplay: "exceptZero",
  style: "percent",
});

/** On a label. From 100% on, as it is shown, the hundredths of one no longer say anything. */
export const shortOf = (move: Move | undefined, change: Floating["change"]) => {
  if (!move) {
    return "…";
  }
  if (move === NO_CHANGE) {
    return "–";
  }
  return Math.abs(shownOf(change ?? 0)) >= 1
    ? whole.format(change ?? 0).replace("-", "−")
    : move.text;
};

const spokenOf = (move: Move | undefined) => {
  if (!move) {
    return "loading";
  }
  return move.dir === "flat"
    ? move.text
    : `${move.dir} ${move.text.replace(/^[+−]/u, "")}`;
};

/** Read out in place of a stock in the scene. Nothing twice, and nothing that is not there. */
export const labelOf = (
  { name, symbol }: Pick<Holding, "name" | "symbol">,
  move: Move | undefined,
  snapshot: Snapshot | null | undefined
) =>
  [
    name.trim() === symbol ? "" : name.trim(),
    symbol,
    spokenOf(move),
    snapshot === undefined ? "" : priceOf(snapshot),
  ]
    .filter((part) => part !== "")
    .join(", ");

/** "8 up, 2 down", or nothing before the first prices. */
export const countOf = (moves: readonly (Move | undefined)[]) => {
  const parts = (["up", "down", "flat"] as const).flatMap((dir) => {
    const count = moves.filter(
      (move) => move !== NO_CHANGE && move?.dir === dir
    ).length;
    return count > 0 ? [`${count} ${dir}`] : [];
  });
  return parts.length > 0 ? parts.join(", ") : undefined;
};
