import type { Snapshot } from "@/lib/api/queries";

/*
 * Prices and changes as the pages show them.
 *
 * A snapshot is undefined while prices load, and null for a stock that has none.
 */

/** A change, ready to draw and to read. */
export interface Move {
  dir: "down" | "flat" | "up";
  /** "+1.24%", with a real minus sign for a loss. */
  text: string;
}

const HUNDREDTHS_OF_A_PERCENT = 10_000;

const percent = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
  signDisplay: "exceptZero",
  style: "percent",
});
const dollars = new Intl.NumberFormat("en-US", {
  currency: "USD",
  style: "currency",
});
/** Takes up the line that a figure will be on, so that nothing moves when it comes. */
export const BLANK = "\u00A0";

const flat = (text: string): Move => ({ dir: "flat", text });

/** A change as it is shown: to a hundredth of a percent. */
export const shownOf = (change: number) =>
  Math.round(change * HUNDREDTHS_OF_A_PERCENT) / HUNDREDTHS_OF_A_PERCENT;

export const toMove = (change: number): Move => {
  // Rounded as it is shown, so that a colour never disagrees with the figure it is on.
  const shown = shownOf(change);
  const text = percent.format(shown).replace("-", "−");
  if (shown === 0) {
    return flat(text);
  }
  return { dir: shown > 0 ? "up" : "down", text };
};

/** The plain mean: no change weighs more than another. Nothing of none. */
export const meanOf = (changes: readonly number[]) =>
  changes.length === 0
    ? undefined
    : changes.reduce((total, change) => total + change, 0) / changes.length;

/** From one price to another, as a fraction. Null from a price of 0: that is no number. */
export const changeFrom = (from: number, to: number) => {
  const change = to / from - 1;
  return Number.isFinite(change) ? change : null;
};

/** Change since the previous close, as a fraction. Null when either price is unknown. */
export const changeOf = (snapshot: Snapshot | null | undefined) =>
  snapshot && snapshot.previousClose !== null
    ? changeFrom(snapshot.previousClose, snapshot.price)
    : null;

export const moveOf = (snapshot: Snapshot | null | undefined): Move => {
  // Without a price, the line above says so already.
  if (!snapshot) {
    return flat(BLANK);
  }
  const change = changeOf(snapshot);
  return change === null ? flat("No change known") : toMove(change);
};

export const priceOf = (snapshot: Snapshot | null | undefined) => {
  if (snapshot === undefined) {
    return BLANK;
  }
  return snapshot === null ? "No price" : dollars.format(snapshot.price);
};

const TONES: Record<Move["dir"], string> = {
  down: "text-destructive",
  flat: "text-muted-foreground",
  up: "text-chart-1",
};

export const toneOf = ({ dir }: Move) => TONES[dir];
