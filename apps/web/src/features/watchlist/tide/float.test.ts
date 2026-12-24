import { describe, expect, test } from "bun:test";

import { FLOOR, SUN, isCalm, settle as settleAround, sizeOf } from "./float";
import type { Floating, Scene, Tide } from "./float";

const PHONE: Scene = { height: 640, rem: 16, width: 390 };
const DESKTOP: Scene = { height: 740, rem: 16, width: 1440 };

const settle = (floating: readonly Floating[], scene: Scene) =>
  settleAround(floating, 0.004, scene);

/** Always the same numbers, spread between -1 and 1. */
const wobble = (index: number) => Math.sin(index * 12.9898);
const many = (count: number, change = (index: number) => wobble(index) / 20) =>
  Array.from({ length: count }, (_, index): Floating => ({
    change: change(index),
    symbol: `S${index}`,
  }));

/** Everything with its label, as it is drawn. */
const boxesOf = ({ logo, places, sun }: Tide, rem: number) =>
  [...places, ...(sun ? [["sun", sun] as const] : [])].map(
    ([symbol, { x, y }]) => {
      const { height, width } =
        symbol === "sun" ? { height: SUN, width: SUN } : sizeOf(logo);
      return {
        bottom: y + height * rem,
        left: x - (width * rem) / 2,
        right: x + (width * rem) / 2,
        symbol,
        top: y,
      };
    }
  );

const overlapsIn = (tide: Tide, rem: number) => {
  const boxes = boxesOf(tide, rem);
  return boxes.flatMap((a, index) =>
    boxes
      .slice(index + 1)
      .filter(
        (b) =>
          a.left < b.right &&
          b.left < a.right &&
          a.top < b.bottom &&
          b.top < a.bottom
      )
      .map((b) => `${a.symbol} ${b.symbol}`)
  );
};

describe("settle", () => {
  for (const [name, scene] of Object.entries({
    desktop: DESKTOP,
    narrow: { height: 420, rem: 16, width: 320 },
    phone: PHONE,
    sideways: { height: 288, rem: 16, width: 844 },
    "very large text": { height: 640, rem: 40, width: 320 },
  })) {
    for (const count of [1, 2, 10, 30, 60, 200]) {
      test(`keeps ${count} apart and inside: ${name}`, () => {
        const tide = settle(many(count), scene);
        expect(tide.places.size).toBe(count);
        expect(overlapsIn(tide, scene.rem)).toEqual([]);
        for (const box of boxesOf(tide, scene.rem)) {
          expect(box.top).toBeGreaterThanOrEqual(0);
          expect(box.bottom).toBeLessThanOrEqual(
            tide.height - FLOOR * scene.rem
          );
          expect(box.left).toBeGreaterThanOrEqual(0);
          expect(box.right).toBeLessThanOrEqual(scene.width);
        }
      });
    }
  }

  test("puts those that are down under the line and the others over it", () => {
    const floating = many(30);
    const { line, places } = settle(floating, PHONE);
    for (const { change, symbol } of floating) {
      expect((places.get(symbol)?.y ?? 0) > line).toBe((change ?? 0) < 0);
    }
  });

  test("puts the largest gain at the top and the largest loss at the bottom", () => {
    const { places } = settle(
      [
        { change: 0.01, symbol: "A" },
        { change: 0.09, symbol: "B" },
        { change: -0.01, symbol: "C" },
        { change: -0.09, symbol: "D" },
      ],
      DESKTOP
    );
    const byHeight = [...places]
      .toSorted(([, a], [, b]) => a.y - b.y)
      .map(([symbol]) => symbol);
    expect(byHeight).toEqual(["B", "A", "C", "D"]);
  });

  for (const count of [5, 10, 20, 30]) {
    test(`shows ${count} on a phone without scrolling, whichever way they went`, () => {
      for (const change of [
        wobble,
        () => 0.02,
        () => -0.02,
        (index: number) => Math.abs(wobble(index)),
      ]) {
        expect(settle(many(count, change), PHONE).height).toBe(PHONE.height);
      }
    });
  }

  for (const [name, scene] of Object.entries({
    desktop: DESKTOP,
    phone: PHONE,
  })) {
    for (const count of [10, 30, 60]) {
      test(`never has a clearly smaller move further out: ${count}, ${name}`, () => {
        const floating = many(count);
        const { logo, places } = settle(floating, scene);
        // What it may be moved by for room, twice: one up and the other down.
        const slack = (sizeOf(logo).height + 0.375) * 16 * 1.2 + 1;
        const sides = [1, -1].map((sign) =>
          floating
            .filter(({ change }) => Math.sign(change ?? 0) === sign)
            .toSorted((a, b) => ((b.change ?? 0) - (a.change ?? 0)) * sign)
            .map(({ symbol }) => (places.get(symbol)?.y ?? 0) * sign)
        );
        for (const heights of sides) {
          for (const [index, height] of heights.entries()) {
            expect(height).toBeLessThanOrEqual(
              Math.min(...heights.slice(index)) + slack
            );
          }
        }
      });
    }
  }

  test("is in strict order once it is stacked", () => {
    const floating = many(30);
    const { places, stacked } = settle(floating, PHONE);
    expect(stacked).toBe(true);
    const heights = floating
      .toSorted((a, b) => (b.change ?? 0) - (a.change ?? 0))
      .map(({ symbol }) => places.get(symbol)?.y ?? 0);
    expect(heights).toEqual(heights.toSorted((a, b) => a - b));
  });

  test("has a logo for each of ten on a phone, and of thirty on a desktop", () => {
    expect(settle(many(10), PHONE).logo).toBeGreaterThan(0);
    expect(settle(many(30), DESKTOP).logo).toBeGreaterThan(0);
  });

  test("marks round changes where a stock with that change is", () => {
    const { logo, places, rungs } = settle(
      [
        { change: 0.05, symbol: "A" },
        { change: 0.02, symbol: "B" },
        { change: -0.01, symbol: "C" },
      ],
      DESKTOP
    );
    const at = (change: number) =>
      rungs.find((rung) => rung.change === change)?.y ?? Number.NaN;
    const bottom = (places.get("B")?.y ?? 0) + sizeOf(logo).height * 16;
    expect(Math.abs(at(0.02) - bottom)).toBeLessThanOrEqual(1);
    expect(Math.abs(at(-0.01) - (places.get("C")?.y ?? 0))).toBeLessThanOrEqual(
      1
    );
  });

  test("raises the water as more of them are down", () => {
    const up = settle(
      many(10, () => 0.02),
      PHONE
    );
    const down = settle(
      many(10, () => -0.02),
      PHONE
    );
    expect(down.line).toBeLessThan(up.line);
  });

  test("leaves what is not known on the water", () => {
    const { line, places } = settle(
      [
        { change: undefined, symbol: "A" },
        { change: null, symbol: "B" },
        { change: 0.05, symbol: "C" },
      ],
      DESKTOP
    );
    expect(places.get("A")?.y).toBe(places.get("B")?.y);
    expect(places.get("A")?.y).toBeLessThan(line);
    expect(places.get("A")?.y).toBeGreaterThan(places.get("C")?.y ?? 0);
  });
});

describe("isCalm", () => {
  const before = [
    { change: 0.04, symbol: "A" },
    { change: 0.001, symbol: "B" },
  ];

  test("holds still for a small move", () => {
    expect(
      isCalm(before, [{ change: 0.041, symbol: "A" }, ...before.slice(1)])
    ).toBe(true);
  });
  test("does not for a large one", () => {
    expect(
      isCalm(before, [{ change: 0.06, symbol: "A" }, ...before.slice(1)])
    ).toBe(false);
  });
  test("does not for one that goes under", () => {
    expect(
      isCalm(before, [...before.slice(0, 1), { change: -0.001, symbol: "B" }])
    ).toBe(false);
  });
  test("does not for a price that arrives", () => {
    expect(
      isCalm([{ change: undefined, symbol: "A" }], [{ change: 0, symbol: "A" }])
    ).toBe(false);
  });
  test("does not for another list", () => {
    expect(isCalm(before, before.toReversed())).toBe(false);
    expect(isCalm(before, before.slice(1))).toBe(false);
  });
});
