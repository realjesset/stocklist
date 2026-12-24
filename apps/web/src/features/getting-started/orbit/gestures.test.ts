import { describe, expect, test } from "bun:test";

import { createPushes, pixelsOf } from "./gestures";
import type { Pushes } from "./gestures";

/** A trackpad sends a scroll about every 16 ms. */
const FRAME = 16;

/** Fingers that speed up to `peak` pixels a scroll and are lifted there. */
const push = (peak: number, way = 1) =>
  [0.1, 0.25, 0.5, 0.8, 1].map((share) => way * peak * share);

/** What the trackpad adds by itself after the fingers are lifted: slower with every scroll. */
const runOn = (from: number, way = 1) => {
  const deltas: number[] = [];
  for (let size = from * 0.92; size >= 1; size *= 0.92) {
    deltas.push(way * Math.round(size));
  }
  return deltas;
};

/** Feeds the scrolls one frame apart, from `startAt` on, and returns the steps they make. */
const stepsOf = (stepOf: Pushes, deltas: readonly number[], startAt = 0) =>
  deltas
    .map((deltaX, index) => stepOf(deltaX, startAt + index * FRAME))
    .filter((step) => step !== 0);

describe("a sideways scroll on the trackpad", () => {
  test("is one step, however long the trackpad runs on after it", () => {
    const deltas = [...push(60), ...runOn(60)];
    // Far more than one step's worth of scrolling: over a thousand pixels.
    expect(deltas.reduce((sum, delta) => sum + delta, 0)).toBeGreaterThan(700);
    expect(stepsOf(createPushes(), deltas)).toEqual([1]);
  });

  test("is no step when it is short", () => {
    expect(stepsOf(createPushes(), [10, 20, 25, 20, 10])).toEqual([]);
  });

  test("goes the way it is pushed", () => {
    expect(
      stepsOf(createPushes(), [...push(60, -1), ...runOn(60, -1)])
    ).toEqual([-1]);
  });

  test("steps again after a pause", () => {
    const stepOf = createPushes();
    const first = [...push(60), ...runOn(60)];
    expect(stepsOf(stepOf, first)).toEqual([1]);
    const later = first.length * FRAME + 400;
    expect(stepsOf(stepOf, [...push(60), ...runOn(60)], later)).toEqual([1]);
  });

  test("steps again when the fingers push anew while the last push still runs on", () => {
    const stepOf = createPushes();
    const coasting = runOn(60).filter((delta) => delta >= 8);
    const deltas = [...push(60), ...coasting, ...push(60), ...runOn(60)];
    expect(stepsOf(stepOf, deltas)).toEqual([1, 1]);
  });

  test("takes two scrolls that arrive as one for what they are", () => {
    const stepOf = createPushes();
    const deltas = [...push(60), ...runOn(60)];
    const steps: number[] = [];
    let at = 0;
    for (const [index, deltaX] of deltas.entries()) {
      // Every fifth scroll comes a frame late, together with the one after it.
      const late = index % 5 === 3;
      const doubled = index % 5 === 4;
      at += FRAME;
      if (!late) {
        const size = doubled ? deltaX + (deltas[index - 1] ?? 0) : deltaX;
        steps.push(stepOf(size, at));
      }
    }
    expect(steps.filter((step) => step !== 0)).toEqual([1]);
  });

  test("steps back when it is pushed the other way", () => {
    const stepOf = createPushes();
    const deltas = [...push(60), ...runOn(60).slice(0, 6), ...push(60, -1)];
    expect(stepsOf(stepOf, deltas)).toEqual([1, -1]);
  });

  test("does not add up what is scrolled before a pause to what comes after", () => {
    const stepOf = createPushes();
    expect(stepsOf(stepOf, [30, 30, 20])).toEqual([]);
    expect(stepsOf(stepOf, [30, 30, 20], 1000)).toEqual([]);
  });
});

describe("a wheel that does not count in pixels", () => {
  const PAGE = 800;

  test("pixels are taken as they are", () => {
    expect(pixelsOf(37, 0, PAGE)).toBe(37);
  });

  test("a notch in lines is a step, where three lines for pixels would be none", () => {
    expect(createPushes()(3, 0)).toBe(0);
    expect(createPushes()(pixelsOf(3, 1, PAGE), 0)).toBe(1);
    expect(createPushes()(pixelsOf(-3, 1, PAGE), 0)).toBe(-1);
  });

  test("a page is as wide as the canvas, and a step", () => {
    expect(pixelsOf(1, 2, PAGE)).toBe(PAGE);
    expect(createPushes()(pixelsOf(-1, 2, PAGE), 0)).toBe(-1);
  });
});
