import { afterAll, beforeAll, describe, expect, spyOn, test } from "bun:test";

import {
  getThemeTier,
  measureRefreshInterval,
  startFrameSampler,
} from "./tier";

/*
 * The theme change's grading, on a page that is stood in for: frames come when the test says
 * so. The module keeps its tier for as long as the tests run, so they follow each other like
 * one visit.
 */

const FAST = 1000 / 60;
const CAPPED = 1000 / 30;
/** Frames of a theme change: more than enough to be judged. */
const CHANGE = 20;
/** Idle frames that finish a measurement of the display. */
const MEASURED = 12;

let clock = 1000;
let waiting: FrameRequestCallback[] = [];

/** The next frames, each this long after the one before. */
const frames = (count: number, ms: number) => {
  for (let index = 0; index < count; index += 1) {
    clock += ms;
    const due = waiting;
    waiting = [];
    for (const tick of due) {
      tick(clock);
    }
  }
};

/** A theme change that runs to its end at this many milliseconds a frame. */
const change = (ms: number) => {
  const sampler = startFrameSampler(clock);
  frames(CHANGE, ms);
  sampler.finish();
};

const STOOD_IN = {
  cancelAnimationFrame: () => {
    waiting = [];
  },
  document: {
    addEventListener: () => {
      // The page stays in view.
    },
    hidden: false,
    querySelector: () => null,
    removeEventListener: () => {
      // The page stays in view.
    },
  },
  requestAnimationFrame: (tick: FrameRequestCallback) => {
    waiting.push(tick);
    return waiting.length;
  },
  window: { location: { href: "http://localhost/" } },
};
const before = new Map<string, PropertyDescriptor | undefined>();
const now = spyOn(performance, "now");

beforeAll(() => {
  now.mockImplementation(() => clock);
  for (const [name, value] of Object.entries(STOOD_IN)) {
    before.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { configurable: true, value });
  }
});

afterAll(() => {
  now.mockRestore();
  for (const [name, descriptor] of before) {
    if (descriptor) {
      Object.defineProperty(globalThis, name, descriptor);
    } else {
      Reflect.deleteProperty(globalThis, name);
    }
  }
});

describe("a display that is capped after it was measured", () => {
  test("does not step a capable device down, however quickly the changes follow", () => {
    measureRefreshInterval();
    frames(MEASURED, FAST);

    // The cap begins. The first change is held against 60 Hz, and runs late for it.
    change(CAPPED);
    // The second one starts before the display is measured again.
    frames(3, CAPPED);
    change(CAPPED);
    expect(getThemeTier()).toBe("high");

    // Measured at 30 Hz, the changes are on time.
    frames(MEASURED, CAPPED);
    change(CAPPED);
    frames(MEASURED, CAPPED);
    change(CAPPED);
    expect(getThemeTier()).toBe("high");
  });
});

describe("a device that is too slow for the change", () => {
  test("steps down after two late changes in a row, each against a fresh measurement", () => {
    frames(MEASURED, FAST);
    change(35);
    expect(getThemeTier()).toBe("high");

    frames(MEASURED, FAST);
    change(35);
    expect(getThemeTier()).toBe("mid");
  });

  test("a change that cut the measurement short neither counts nor clears the count", () => {
    frames(MEASURED, FAST);
    change(35);
    frames(3, FAST);
    change(35);
    expect(getThemeTier()).toBe("mid");

    frames(MEASURED, FAST);
    change(35);
    expect(getThemeTier()).toBe("low");
  });
});
