import { describe, expect, test } from "bun:test";

import type { Section } from "../model";
import { HAND, deal, leftIn } from "./deal";
import { dealHand, decided, redealt, undone, withoutUnchosen } from "./hand";
import type { Hand } from "./hand";

const NONE: ReadonlySet<string> = new Set();

/** A chosen category with stocks named after it: "ai" has AI0, AI1 and so on. */
const section = (id: string, stocks: number | null): Section => ({
  category: { id, name: id, source: null, stocks: null },
  stocks:
    stocks === null
      ? null
      : Array.from({ length: stocks }, (_, at) => ({
          exchange: "NASDAQ",
          name: `${id} ${at}`,
          symbol: `${id.toUpperCase()}${at}`,
        })),
});

const symbolsOf = ({ cards }: Pick<Hand, "cards">) =>
  cards.map(({ stock }) => stock.symbol);

/** The same hand with these stocks on it, in this order. */
const handOf = (symbols: readonly string[]): Hand => ({
  cards: symbols.map((symbol) => ({
    category: section("ai", 0).category,
    stock: { exchange: "NASDAQ", name: symbol, symbol },
  })),
  decided: [],
  round: 0,
});

describe("a deal", () => {
  const sections = [
    section("ai", 12),
    section("chips", 12),
    section("etfs", 3),
  ];

  test("is at most a hand of cards, each stock once", () => {
    const cards = symbolsOf({ cards: deal(sections, [], NONE) });
    expect(cards).toHaveLength(HAND);
    expect(new Set(cards).size).toBe(HAND);
  });

  test("takes a card of each category in turn, for as long as it has some", () => {
    const cards = deal(sections, [], NONE);
    const turns = [0, 3, 6].map((from) =>
      cards
        .slice(from, from + 3)
        .map(({ category }) => category.id)
        .toSorted()
    );
    expect(turns).toEqual([
      ["ai", "chips", "etfs"],
      ["ai", "chips", "etfs"],
      ["ai", "chips", "etfs"],
    ]);
    // The small category has run out: the others go on by themselves.
    expect(cards.slice(9).some(({ category }) => category.id === "etfs")).toBe(
      false
    );
  });

  test("leaves out what is on the watchlist and what was turned down", () => {
    const few = [section("ai", 4), section("chips", null)];
    const cards = symbolsOf({
      cards: deal(few, ["AI0"], new Set(["AI2"])),
    });
    expect(cards.toSorted()).toEqual(["AI1", "AI3"]);
  });

  test("counts what could still be dealt, and what was turned down", () => {
    const few = [section("ai", 4), section("chips", 20)];
    expect(leftIn(few, ["AI0"], new Set(["AI2", "CHIPS1"]))).toEqual({
      next: HAND,
      turnedDown: 2,
    });
    // Turned down and picked after all: it is not there to look at again.
    expect(
      leftIn([section("ai", 2)], ["AI0"], new Set(["AI0", "AI1"]))
    ).toEqual({ next: 0, turnedDown: 1 });
  });
});

describe("a decision", () => {
  test("to the right puts the stock on the watchlist, to the left does not", () => {
    const right = decided(handOf(["A", "B"]), "right", []);
    expect(right).toMatchObject({ added: true, symbol: "A" });
    expect(right?.hand.decided).toEqual([{ added: true, way: "right" }]);

    const left = decided(handOf(["A", "B"]), "left", []);
    expect(left).toMatchObject({ added: false, symbol: "A" });
  });

  test("is on the card after the ones that are decided", () => {
    const first = decided(handOf(["A", "B"]), "left", []);
    const second = first && decided(first.hand, "right", []);
    expect(second).toMatchObject({ added: true, symbol: "B" });
    expect(second && decided(second.hand, "right", [])).toBeNull();
  });

  test("to the right adds nothing that is on the watchlist already", () => {
    expect(decided(handOf(["A"]), "right", ["A"])).toMatchObject({
      added: false,
      symbol: "A",
    });
  });
});

describe("taking a decision back", () => {
  test("is not there to do before the first card is decided", () => {
    expect(undone(handOf(["A"]), [])).toBeNull();
  });

  test("brings the card back, and takes its stock off the watchlist", () => {
    const picked = decided(handOf(["A", "B"]), "right", []);
    const back = picked && undone(picked.hand, ["A"]);
    expect(back).toMatchObject({ removed: true, symbol: "A", way: "right" });
    expect(back?.hand.decided).toEqual([]);
  });

  test("leaves a pick alone that another tab made before this card did", () => {
    const picked = decided(handOf(["A", "B"]), "right", ["A"]);
    expect(picked && undone(picked.hand, ["A"])).toMatchObject({
      removed: false,
      way: "right",
    });
  });

  test("takes nothing off that was taken off among the picks since", () => {
    const picked = decided(handOf(["A", "B"]), "right", []);
    expect(picked && undone(picked.hand, [])).toMatchObject({ removed: false });
  });

  test("of a pass tells which symbol is no longer passed, and touches no pick", () => {
    const passed = decided(handOf(["A", "C"]), "left", ["B"]);
    expect(passed && undone(passed.hand, ["B"])).toMatchObject({
      removed: false,
      symbol: "A",
      way: "left",
    });
  });

  test("goes one at a time, back to the first card", () => {
    const first = decided(handOf(["A", "B", "C"]), "left", []);
    const second = first && decided(first.hand, "right", []);
    const back = second && undone(second.hand, ["B"]);
    expect(back).toMatchObject({ removed: true, symbol: "B" });
    expect(back && undone(back.hand, [])).toMatchObject({
      symbol: "A",
      way: "left",
    });
  });

  test("is not there to do once the last card is decided", () => {
    const first = decided(handOf(["A", "B"]), "left", []);
    const last = first && decided(first.hand, "right", []);
    expect(last?.hand.decided).toHaveLength(2);
    expect(last && undone(last.hand, ["B"])).toBeNull();
  });
});

describe("a category that another tab took off", () => {
  const hand: Hand = {
    cards: ["ai", "chips", "ai", "chips", "ai"].map((id, at) => ({
      category: section(id, 0).category,
      stock: { exchange: "NASDAQ", name: `${id} ${at}`, symbol: `S${at}` },
    })),
    decided: [],
    round: 0,
  };

  test("has its cards to come taken out, but not the one in front", () => {
    const first = decided(hand, "left", []);
    // S1, of chips, is in front now.
    const left = first && withoutUnchosen(first.hand, new Set(["ai"]));
    expect(left && symbolsOf(left)).toEqual(["S0", "S1", "S2", "S4"]);
    expect(left?.decided).toEqual(first?.hand.decided);
  });

  test("keeps the cards that were decided, so that they can be taken back", () => {
    const first = decided(hand, "right", []);
    const second = first && decided(first.hand, "left", []);
    const left = second && withoutUnchosen(second.hand, new Set(["ai"]));
    expect(left && symbolsOf(left)).toEqual(["S0", "S1", "S2", "S4"]);
    expect(left && undone(left, ["S0"])).toMatchObject({ symbol: "S1" });
  });

  test("leaves the hand as it is while every category is chosen", () => {
    expect(withoutUnchosen(hand, new Set(["ai", "chips"]))).toBe(hand);
  });
});

describe("dealing again", () => {
  const sections = [section("ai", 4)];

  test("deals what was not decided on, as another round", () => {
    const hand = dealHand(sections, [], NONE);
    const next = redealt(hand, sections, ["AI0"], new Set(["AI1"]));
    expect(next.forget).toBe(false);
    expect(symbolsOf(next.hand).toSorted()).toEqual(["AI2", "AI3"]);
    expect(next.hand).toMatchObject({ decided: [], round: hand.round + 1 });
  });

  test("brings back what was turned down once nothing else is left, but never a pick", () => {
    const hand = dealHand(sections, [], NONE);
    const next = redealt(
      hand,
      sections,
      ["AI0"],
      new Set(["AI1", "AI2", "AI3"])
    );
    expect(next.forget).toBe(true);
    expect(symbolsOf(next.hand).toSorted()).toEqual(["AI1", "AI2", "AI3"]);
  });
});
