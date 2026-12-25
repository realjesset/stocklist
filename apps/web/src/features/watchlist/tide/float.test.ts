import { describe, expect, test } from "bun:test";

import {
  FLOOR,
  SUN,
  holdOf,
  isCalm,
  isDown,
  settle as settleAround,
  sizeOf,
} from "./float";
import type { Floating, Scene, Settled } from "./float";

const PHONE: Scene = { height: 640, rem: 16, width: 390 };
const DESKTOP: Scene = { height: 740, rem: 16, width: 1440 };

const settle = (floating: readonly Floating[], scene: Scene) =>
  settleAround(floating, 0.004, scene);

/** Always the same numbers, spread between -1 and 1. */
const wobble = (index: number) => Math.sin(index * 12.9898);
const many = (
  count: number,
  change: (index: number) => Floating["change"] = (index) => wobble(index) / 20
) =>
  Array.from({ length: count }, (_, index): Floating => ({
    change: change(index),
    symbol: `S${index}`,
  }));

/** Everything with its label, as it is drawn. */
const boxesOf = ({ logo, places, sun }: Settled, rem: number) =>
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

const overlapsIn = (tide: Settled, rem: number) => {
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

  for (const [name, scene, count, logo] of [
    ["phone", PHONE, 40, 4],
    ["phone", PHONE, 80, 4],
    ["phone", PHONE, 81, 0],
    ["text of no whole size", { height: 640, rem: 17.04, width: 390 }, 40, 4],
    ["desktop", DESKTOP, 300, 0],
  ] as const) {
    test(`scrolls ${logo > 0 ? "with" : "without"} logos and is no higher than its rows: ${count}, ${name}`, () => {
      for (const change of [wobble, () => 0.02, () => -0.02, () => 0]) {
        const tide = settle(many(count, change), scene);
        expect(tide.logo).toBe(logo);
        expect(tide.height).toBeGreaterThan(scene.height);
        const { rem } = scene;
        const gap = 0.375 * rem;
        const tall = sizeOf(tide.logo).height * rem;
        const tops = [...tide.places.values()]
          .map(({ y }) => y)
          .toSorted((a, b) => a - b);
        const sky = tops.filter((top) => top < tide.line);
        const sea = tops.filter((top) => top > tide.line);
        // No row is left out on a side, and none between the two but the water.
        for (const side of [sky, sea]) {
          for (const [index, top] of side.slice(1).entries()) {
            expect(top - (side[index] ?? 0)).toBeLessThanOrEqual(
              tall + gap + 1
            );
          }
        }
        if (sky.length > 0 && sea.length > 0) {
          expect((sea[0] ?? 0) - (sky.at(-1) ?? 0)).toBeLessThanOrEqual(
            tall + gap * 2 + 1
          );
        }
        // A side without a stock has one row, or what the sun takes where it is beside them.
        const empty =
          Math.max(
            tall + gap,
            scene.width >= 48 * rem ? (SUN + 0.375) * rem : 0
          ) + gap;
        const free = (side: readonly number[]) =>
          (side.length === 0 ? empty : 0) + gap / 2 + 2;
        expect(tops[0] ?? 0).toBeLessThanOrEqual(free(sky));
        expect(
          tide.height - FLOOR * rem - ((tops.at(-1) ?? 0) + tall)
        ).toBeLessThanOrEqual(free(sea));
      }
    });
  }

  for (const count of [81, 200]) {
    test(`has labels alone for ${count}, also where logos fit on one screen`, () => {
      for (const scene of [DESKTOP, { height: 1300, rem: 16, width: 2560 }]) {
        const tide = settle(many(count), scene);
        expect(tide.logo).toBe(0);
        expect(tide.stacked).toBe(true);
        expect(tide.height).toBe(scene.height);
      }
    });
  }

  test("has room for the sun beside rows that scroll, however few are on its side", () => {
    for (const sign of [1, -1]) {
      // One row on the side of the average, which is lower than the sun.
      const tide = settleAround(
        many(300, (index) => (index < 15 ? 0.1 : -0.002) * sign),
        0.0031 * sign,
        DESKTOP
      );
      expect(tide.height).toBeGreaterThan(DESKTOP.height);
      expect(overlapsIn(tide, DESKTOP.rem)).toEqual([]);
      const top = tide.sun?.y ?? Number.NaN;
      expect(top).toBeGreaterThanOrEqual(0);
      expect(top + SUN * DESKTOP.rem).toBeLessThanOrEqual(
        tide.height - FLOOR * DESKTOP.rem
      );
      expect(top > tide.line).toBe(sign < 0);
    }
  });

  test("moves the water before it scrolls or leaves the logos out", () => {
    // Two rows up and one down: more than the sky has where the water is wanted.
    const scene = { height: 360, rem: 16, width: 320 };
    const tide = settle(
      many(6, (index) => (index === 0 ? -0.02 : 0.02)),
      scene
    );
    expect(tide.height).toBe(scene.height);
    expect(tide.logo).toBe(3);
    expect(overlapsIn(tide, scene.rem)).toEqual([]);
    for (const box of boxesOf(tide, scene.rem)) {
      expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.bottom).toBeLessThanOrEqual(tide.height - FLOOR * scene.rem);
    }
    // Six rows on one side, and a line that is still in the scene with none on the other.
    for (const change of [0.02, -0.02]) {
      const onOneSide = settle(
        many(30, () => change),
        PHONE
      );
      expect(onOneSide.height).toBe(PHONE.height);
      expect(onOneSide.logo).toBe(3);
      expect(onOneSide.line).toBeGreaterThan(0);
      expect(onOneSide.line).toBeLessThan(PHONE.height - FLOOR * PHONE.rem);
    }
  });

  for (const count of [5, 10, 20]) {
    test(`shows ${count} on a phone with logos and without scrolling, whichever way they went`, () => {
      for (const change of [
        wobble,
        () => 0.02,
        () => -0.02,
        (index: number) => Math.abs(wobble(index)),
      ]) {
        const tide = settle(many(count, change), PHONE);
        expect(tide.height).toBe(PHONE.height);
        expect(tide.logo).toBeGreaterThan(0);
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

  test("has a logo for each of ten on a phone, and of up to eighty on a desktop", () => {
    expect(settle(many(10), PHONE).logo).toBeGreaterThan(0);
    expect(settle(many(30), DESKTOP).logo).toBeGreaterThan(0);
    expect(settle(many(80), DESKTOP).logo).toBeGreaterThan(0);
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

  test("has every line on its own side of the water, also without room on one", () => {
    for (const scene of [
      { height: 420, rem: 16, width: 320 },
      PHONE,
      DESKTOP,
    ]) {
      for (const change of [0.01, -0.01, 0.3]) {
        const { line, rungs } = settle([{ change, symbol: "A" }], scene);
        for (const rung of rungs) {
          expect(rung.y < line).toBe(rung.change > 0);
        }
      }
    }
  });

  test("has no line deeper than all of it", () => {
    const { rungs } = settle(
      [
        { change: 12, symbol: "A" },
        { change: -0.5, symbol: "B" },
      ],
      DESKTOP
    );
    const changes = rungs.map(({ change }) => change);
    expect(Math.max(...changes)).toBeGreaterThan(1);
    expect(Math.min(...changes)).toBeLessThan(0);
    expect(Math.min(...changes)).toBeGreaterThanOrEqual(-1);
  });

  for (const count of [10, 30]) {
    test(`has no stock past a line that its change is not past: ${count}`, () => {
      const floating = many(count);
      const { logo, places, rungs } = settle(floating, DESKTOP);
      expect(rungs.length).toBeGreaterThan(0);
      const tall = sizeOf(logo).height * DESKTOP.rem;
      for (const { change = 0, symbol } of floating) {
        const top = places.get(symbol)?.y ?? Number.NaN;
        // In the sky it stands on a line, and under water it hangs from one.
        const edge = (change ?? 0) < 0 ? top : top + tall;
        for (const rung of rungs.filter(
          (other) => other.change < 0 === (change ?? 0) < 0
        )) {
          const past = Math.abs(change ?? 0) >= Math.abs(rung.change);
          const further = rung.change < 0 ? edge - rung.y : rung.y - edge;
          expect(past ? further : -further).toBeGreaterThanOrEqual(-1);
        }
      }
    });
  }

  test("leaves what reads 0.00% on the water, whichever way it went", () => {
    const { places } = settle(
      [
        { change: 0, symbol: "A" },
        { change: -0.00004, symbol: "B" },
        { change: 0.00004, symbol: "C" },
        { change: 0.05, symbol: "D" },
        { change: -0.05, symbol: "E" },
      ],
      DESKTOP
    );
    expect(places.get("B")?.y).toBe(places.get("A")?.y);
    expect(places.get("C")?.y).toBe(places.get("A")?.y);
  });

  for (const [name, change] of Object.entries({
    flat: 0,
    loading: undefined,
    unknown: null,
  })) {
    test(`stacks a ${name} list around the water, not up as if it gained`, () => {
      const { line, logo, places, stacked } = settle(
        many(30, () => change),
        PHONE
      );
      expect(stacked).toBe(true);
      const tall = sizeOf(logo).height * PHONE.rem;
      const tops = [...places.values()].map(({ y }) => y);
      const up = line - Math.min(...tops);
      const under = Math.max(...tops) + tall - line;
      expect(Math.abs(up - under)).toBeLessThanOrEqual(tall + PHONE.rem);
    });
  }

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

  test("has no gain under water and no loss over it when rows of flat ones begin to move", () => {
    const flat = holdOf(undefined, { average: 0, floating: many(30, () => 0) });
    expect(settleAround(flat.floating, flat.average, PHONE).stacked).toBe(true);
    // Too little to leave the water, but each of them reads as a gain or a loss now.
    const moved = holdOf(flat, {
      average: 0,
      floating: many(30, (index) => (index % 3 === 0 ? -0.0001 : 0.0001)),
    });
    expect(moved.floating.every(({ change }) => change === 0)).toBe(true);
    const { line, places, stacked } = settleAround(
      moved.floating,
      moved.average,
      PHONE
    );
    expect(stacked).toBe(true);
    for (const [index, { symbol }] of moved.floating.entries()) {
      const y = places.get(symbol)?.y ?? Number.NaN;
      expect(y > line).toBe(index % 3 === 0);
    }
  });

  test("ends on a scene too narrow for one column, whatever the text size", () => {
    const { places } = settle(many(3), { height: 200, rem: 17.04, width: 100 });
    expect(places.size).toBe(3);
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

const heldOf = (changes: readonly Floating["change"][], average = 0.02) => ({
  average,
  floating: changes.map((change, index) => ({ change, symbol: `S${index}` })),
});

describe("isCalm", () => {
  const before = heldOf([0.04, 0.001]);

  test("holds still for a small move", () => {
    expect(isCalm(before, heldOf([0.041, 0.001]))).toBe(true);
  });
  test("does not for a large one", () => {
    expect(isCalm(before, heldOf([0.06, 0.001]))).toBe(false);
  });
  test("does not for one that gets past a line, however small the move", () => {
    // 8% of the largest is 0.8%: within it, but from under +1% to over it.
    const calm = heldOf([0.1, 0.0075]);
    expect(isCalm(calm, heldOf([0.1, 0.0099]))).toBe(true);
    expect(isCalm(calm, heldOf([0.1, 0.0125]))).toBe(false);
    expect(isCalm(heldOf([0.1, -0.0125]), heldOf([0.1, -0.0075]))).toBe(false);
    // What reads +1.00% is on the line already.
    expect(isCalm(calm, heldOf([0.1, 0.009996]))).toBe(false);
  });
  test("does not for one that goes under", () => {
    expect(isCalm(before, heldOf([0.04, -0.001]))).toBe(false);
  });
  test("does not for a price that arrives", () => {
    expect(isCalm(heldOf([undefined]), heldOf([0]))).toBe(false);
  });
  test("does not for another list", () => {
    expect(
      isCalm(before, { ...before, floating: before.floating.toReversed() })
    ).toBe(false);
    expect(isCalm(before, heldOf([0.04]))).toBe(false);
  });
  test("does not for an average that goes under, however little each one moved", () => {
    expect(
      isCalm(heldOf([0.05, -0.049], 0.0005), heldOf([0.05, -0.051], -0.0005))
    ).toBe(false);
  });
});

describe("holdOf", () => {
  test("is the very same for the same news, so that nothing is drawn again", () => {
    const first = holdOf(undefined, heldOf([0.04, -0.00008, null, undefined]));
    const next = holdOf(first, heldOf([0.06, -0.00012, null, 0.01], 0.01));
    expect(next).not.toBe(first);
    expect(holdOf(next, heldOf([0.06, -0.00012, null, 0.01], 0.01))).toBe(next);
  });

  test("keeps a stock on the water while it ticks between 0.00% and 0.01%", () => {
    let held = holdOf(undefined, heldOf([0.04, 0.00002]));
    const first = settleAround(held.floating, held.average, DESKTOP);
    for (const tick of [-0.00006, -0.00004, 0.00006, -0.0001, 0.00004]) {
      held = holdOf(held, heldOf([0.04, tick]));
      expect(held.floating[1]?.change).toBe(0);
      // Nothing is anywhere else for it, and it is the same again for the same tick.
      const { line, places } = settleAround(
        held.floating,
        held.average,
        DESKTOP
      );
      expect(line).toBe(first.line);
      expect([...places]).toEqual([...first.places]);
      expect(holdOf(held, heldOf([0.04, tick]))).toBe(held);
    }
  });

  test("starts from the new picture under another range", () => {
    const day = holdOf(undefined, {
      ...heldOf([0.04, 0, 0.001], 0),
      range: "1D",
    });
    // Close to the day's, and barely off the water: neither is held against another range.
    const year = { ...heldOf([0.041, -0.0001, 0.001], -0.0001), range: "1Y" };
    const placed = holdOf(day, year);
    expect(placed).toBe(year);
    expect(isDown(placed)).toBe(true);
    // Under the same one it is.
    const same = holdOf(day, { ...year, range: "1D" });
    expect(same.floating[1]?.change).toBe(0);
    expect(isDown(same)).toBe(false);
  });

  test("sends it under once it is clearly down, and back when it reads 0.00%", () => {
    const first = holdOf(undefined, heldOf([0.04, 0]));
    const down = holdOf(first, heldOf([0.04, -0.0002]));
    expect(down.floating[1]?.change).toBe(-0.0002);
    // Barely down still: it stays on the side it is on.
    const still = holdOf(down, heldOf([0.04, -0.00008]));
    expect(still).toBe(down);
    const back = holdOf(still, heldOf([0.04, -0.00004]));
    expect(back.floating[1]?.change).toBe(0);
  });

  test("never has a barely positive one stay under, or the reverse", () => {
    const down = holdOf(undefined, heldOf([0.04, -0.0003]));
    const turned = holdOf(down, heldOf([0.04, 0.00008]));
    expect(turned.floating[1]?.change).toBe(0);
  });

  test("keeps the weather while the average ticks around 0.00%, and turns it with the side", () => {
    let held = holdOf(undefined, heldOf([0.01, -0.01], 0.00002));
    for (const average of [-0.00006, 0.00003, -0.00009]) {
      held = holdOf(held, heldOf([0.01, -0.01], average));
      expect(isDown(held)).toBe(false);
    }
    held = holdOf(held, heldOf([0.01, -0.0104], -0.0002));
    expect(isDown(held)).toBe(true);
    // The side of the sun is that of what is written on it.
    expect(held.average).toBe(-0.0002);
    held = holdOf(held, heldOf([0.0105, -0.0104], 0.00005));
    expect(isDown(held)).toBe(false);
  });
});
