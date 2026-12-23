import { useEffect, useState } from "react";
import type { RefObject } from "react";

import type { Section } from "./model";

const STEPS = ["categories", "stocks"] as const;

/** A step of getting started, as it is named in the address. */
export type Step = (typeof STEPS)[number];

export const isStep = (value: string): value is Step =>
  STEPS.some((step) => step === value);

/** To the router, an address with a slash at the end is the same one. */
export const bare = (pathname: string) => pathname.replace(/\/+$/u, "");

/**
 * How many sections it takes to fill the window, from the least height each can have.
 * Rounded up to whole lines of them: one that comes late must not be seen to.
 */
export const fillWindow = (
  heights: readonly number[],
  { above = 0, columns = 1 }: { above?: number; columns?: number }
) => {
  let room = (window.innerHeight - above) * columns;
  let count = 0;
  while (room > 0 && count < heights.length) {
    room -= heights[count] ?? 0;
    count += 1;
  }
  return Math.ceil(count / columns) * columns;
};

/**
 * How many sections to draw. Staged, that is what fills the window at first and `batch` more with
 * every frame, so that the step starts moving at once.
 */
export const useStaged = (
  staged: RefObject<boolean>,
  total: number,
  batch: number,
  first: () => number
) => {
  const [count, setCount] = useState(() => (staged.current ? first() : total));

  useEffect(() => {
    const frame =
      count < total
        ? requestAnimationFrame(() => {
            setCount(count + batch);
          })
        : 0;
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [batch, count, total]);

  return count;
};

/** What the page hands to the skin that is on. The picks outlive a change of skin. */
export interface FlowProps {
  /** Ids of the chosen categories. */
  chosen: ReadonlySet<string>;
  onBack: () => void;
  /** Leaves getting started, with something picked or without. */
  onFinish: () => void;
  onNext: () => void;
  onToggleCategory: (id: string) => void;
  /** With a `source`, a copy of it travels to the symbol's place on the watchlist. */
  onToggleStock: (symbol: string, source?: HTMLElement | null) => void;
  /** Symbols on the watchlist, newest first. */
  picked: readonly string[];
  /** The chosen categories with their stocks. */
  sections: readonly Section[];
  /**
   * On while Next leads to the stocks, so to their top: what is below the window can be drawn a
   * moment later. Any other way there, the browser may have a place further down to return to.
   */
  staged: RefObject<boolean>;
  step: Step;
}
