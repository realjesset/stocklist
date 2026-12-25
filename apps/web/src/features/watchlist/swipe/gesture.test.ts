import { describe, expect, test } from "bun:test";

import { claim, isFarEnough, isOnEdge, outcomeOf } from "./gesture";

describe("claim", () => {
  test.each([
    // Too little to tell, and then sideways.
    [-6, 2, true, "unclear"],
    [-12, 3, true, "card"],
    // A scroll, also one that is slanted, is never the card's.
    [-3, 12, true, "page"],
    [-11, 11, true, "page"],
    [-12, 9, true, "unclear"],
    // To the right there is only something to do on an open card.
    [14, 0, true, "page"],
    [14, 0, false, "card"],
  ] as const)(
    "%p right and %p down, closed %p: %p",
    (right, down, isClosed, whose) => {
      expect(claim(right, down, isClosed)).toBe(whose);
    }
  );
});

test("the sides of the screen are the browser's", () => {
  expect([10, 40, 350, 380].map((x) => isOnEdge(x, 390))).toEqual([
    true,
    false,
    false,
    true,
  ]);
});

describe("outcomeOf", () => {
  const row = { isFar: false, speed: 0, width: 358 };

  test.each([
    ["let go early", { ...row, gap: 40 }, "close"],
    ["let go past the middle of the button", { ...row, gap: 50 }, "open"],
    ["a short flick to the left", { ...row, gap: 20, speed: 0.5 }, "open"],
    ["a flick back", { ...row, gap: 80, speed: -0.5 }, "close"],
    ["a throw from close by", { ...row, gap: 90, speed: 2 }, "open"],
    ["a throw", { ...row, gap: 130, speed: 1.5 }, "remove"],
    ["let go far out", { ...row, gap: 200, isFar: true }, "remove"],
  ] as const)("%s", (_, held, outcome) => {
    expect(outcomeOf(held)).toBe(outcome);
  });
});

test("a card held right at the point of no return does not flicker", () => {
  // Half of a wide row, and 160 px of a narrow one.
  expect(isFarEnough(178, 358, false)).toBe(false);
  expect(isFarEnough(180, 358, false)).toBe(true);
  expect(isFarEnough(170, 358, true)).toBe(true);
  expect(isFarEnough(150, 358, true)).toBe(false);
  expect(isFarEnough(150, 280, false)).toBe(false);
});
