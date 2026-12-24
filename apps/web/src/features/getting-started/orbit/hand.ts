import type { Section } from "../model";
import { deal, leftIn } from "./deal";
import type { Card } from "./deal";

/*
 * The cards that are dealt and what was decided on them: the rules, without the page. What a
 * decision changes on the watchlist and among the passed symbols is told, not done.
 */

/** Left turns a stock down, right picks it. */
export type Way = "left" | "right";

export interface Decision {
  /**
   * It put the stock on the watchlist. One that was there already, picked in another tab, was
   * not put there by this card, and stays when the decision is taken back.
   */
  added: boolean;
  way: Way;
}

export interface Hand {
  cards: readonly Card[];
  /** One for each card from the first on. The card after them is in front. */
  decided: readonly Decision[];
  /** Goes up with every deal: a stock that comes round again is another card. */
  round: number;
}

export const dealHand = (
  sections: readonly Section[],
  picked: readonly string[],
  passed: ReadonlySet<string>,
  round = 0
): Hand => ({ cards: deal(sections, picked, passed), decided: [], round });

/**
 * Without the cards still to come from categories that are no longer chosen: another tab can
 * take one off. The card in front stays, as it is being looked at. The same hand when none goes.
 */
export const withoutUnchosen = (
  hand: Hand,
  chosen: ReadonlySet<string>
): Hand => {
  const front = hand.decided.length;
  const cards = hand.cards.filter(
    ({ category }, index) => index <= front || chosen.has(category.id)
  );
  return cards.length === hand.cards.length ? hand : { ...hand, cards };
};

/** The card in front goes the way. Null when there is none. */
export const decided = (hand: Hand, way: Way, picked: readonly string[]) => {
  const card = hand.cards[hand.decided.length];
  if (!card) {
    return null;
  }
  const { symbol } = card.stock;
  const added = way === "right" && !picked.includes(symbol);
  return {
    /** To put on the watchlist. */
    added,
    hand: { ...hand, decided: [...hand.decided, { added, way }] },
    symbol,
  };
};

/**
 * The last decision is taken back, and its card is in front again. Null when there is none, and
 * once the last card is decided: the picks are looked over then, with the cards out of sight.
 */
export const undone = (hand: Hand, picked: readonly string[]) => {
  const front = hand.decided.length;
  const card = hand.cards[front - 1];
  const last = hand.decided.at(-1);
  if (!card || !last || !hand.cards[front]) {
    return null;
  }
  const { symbol } = card.stock;
  return {
    hand: { ...hand, decided: hand.decided.slice(0, -1) },
    /** To take off the watchlist: it may have been taken off among the picks since. */
    removed: last.added && picked.includes(symbol),
    symbol,
    way: last.way,
  };
};

/**
 * Other cards: stocks that were not decided on yet, or else the ones that were turned down,
 * which are then to be forgotten as such.
 */
export const redealt = (
  hand: Hand,
  sections: readonly Section[],
  picked: readonly string[],
  passed: ReadonlySet<string>
) => {
  const forget = leftIn(sections, picked, passed).next === 0;
  return {
    forget,
    hand: dealHand(
      sections,
      picked,
      forget ? new Set<string>() : passed,
      hand.round + 1
    ),
  };
};
