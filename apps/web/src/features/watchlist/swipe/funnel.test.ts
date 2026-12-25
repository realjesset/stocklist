import { describe, expect, test } from "bun:test";

import { gapAt, heightAt, taper } from "./funnel";

const funnel = { gap: 88, height: 64, mouth: 314, neck: 12, reach: 150 };

describe("the funnel", () => {
  test("starts as the card and ends with all of it in the button", () => {
    expect(gapAt(funnel, 0)).toBe(88);
    expect(heightAt(funnel, 0, 300)).toBe(64);
    // Its left side is where the button is.
    expect(-gapAt(funnel, 1)).toBe(funnel.mouth);
  });

  test("narrows only close to the button", () => {
    expect(heightAt(funnel, 1, funnel.mouth - funnel.reach)).toBe(64);
    expect(heightAt(funnel, 1, funnel.mouth)).toBe(12);
  });
});

/** Where the matrix puts a point of the box. */
const place = (matrix: string, x: number, y: number) => {
  const m = matrix.slice("matrix3d(".length, -1).split(",").map(Number);
  const at = (row: number) =>
    (m[row] ?? 0) * x + (m[4 + row] ?? 0) * y + (m[12 + row] ?? 0);
  return [at(0) / at(3), at(1) / at(3)].map(
    (value) => Math.round(value * 1e6) / 1e6
  );
};

test("neighbouring strips meet, however much each tapers", () => {
  const first = taper(100, 30, 64, 64, 40);
  const second = taper(130, 30, 64, 40, 12);
  expect(place(first, 0, 0)).toEqual([100, 0]);
  expect(place(first, 0, 64)).toEqual([100, 64]);
  for (const y of [0, 32, 64]) {
    expect(place(first, 30, y)).toEqual(place(second, 0, y));
  }
  expect(place(second, 30, 0)).toEqual([160, 26]);
  expect(place(second, 30, 64)).toEqual([160, 38]);
});
