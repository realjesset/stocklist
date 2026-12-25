import { expect, test } from "bun:test";

import { mix, sample } from "./morph";

test("a sampled line keeps its ends and its slope", () => {
  const line = sample([10, 30, 20]);
  expect(line.at(0)).toBe(10);
  expect(line.at(-1)).toBe(20);
  // A quarter of the way, halfway between the first two points.
  expect(line[15]).toBeCloseTo(20.2, 1);
  expect(Math.max(...line)).toBeCloseTo(30, 0);
});

test("lines of one point and of many can be mixed", () => {
  const level = sample([50]);
  const rising = sample([100, 80, 60, 40, 20, 0]);
  expect(level.every((value) => value === 50)).toBe(true);
  expect(mix(level, rising, 0)).toEqual(level);
  expect(mix(level, rising, 1).at(-1)).toBeCloseTo(0);
  expect(mix(level, rising, 0.5).at(0)).toBe(75);
});
