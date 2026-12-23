import type { Category, Stock } from "@/lib/api/queries";

import type { Section } from "../model";

/** A stock to say yes or no to, and the chosen category it comes from. */
export interface Card {
  category: Category;
  stock: Stock;
}

/** How many cards are dealt at a time: few enough to get to the end of. */
const HAND = 15;

/**
 * Symbols that were turned down. They outlive the step, so that going back for another category
 * does not bring them up again, but not the visit.
 */
const passed = new Set<string>();

export const pass = (symbol: string) => {
  passed.add(symbol);
};
export const unpass = (symbol: string) => {
  passed.delete(symbol);
};
export const forgetPassed = () => {
  passed.clear();
};

const shuffled = <T>(items: readonly T[]) =>
  items
    .map((item) => ({ at: Math.random(), item }))
    .toSorted((a, b) => a.at - b.at)
    .map(({ item }) => item);

/** How many cards could still be dealt, and how many were turned down. */
export const leftIn = (
  sections: readonly Section[],
  picked: readonly string[]
) => {
  const open = sections
    .flatMap(({ stocks }) => stocks ?? [])
    .filter(({ symbol }) => !picked.includes(symbol));
  const turnedDown = open.filter(({ symbol }) => passed.has(symbol)).length;
  return {
    next: Math.min(HAND, open.length - turnedDown),
    turnedDown,
  };
};

/** Random stocks that were not decided on yet, a card of each category in turn. */
export const deal = (
  sections: readonly Section[],
  picked: readonly string[]
): Card[] => {
  const piles = shuffled(sections).map(({ category, stocks }) =>
    shuffled(stocks ?? [])
      .filter(({ symbol }) => !passed.has(symbol) && !picked.includes(symbol))
      .map((stock) => ({ category, stock }))
  );
  const rounds = Math.max(0, ...piles.map(({ length }) => length));
  return Array.from({ length: rounds }, (_, round) =>
    piles.flatMap((pile) => pile[round] ?? [])
  )
    .flat()
    .slice(0, HAND);
};
