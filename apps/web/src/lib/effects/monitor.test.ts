import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";

import { createMonitor, watchMotion } from "./monitor";
import type { Monitor } from "./monitor";

interface Moment {
  /** Since the start, in ms. */
  at: number;
  /** The monitor let the frame draw. */
  drawn: boolean;
  /** Which frame it is. */
  index: number;
  moving: boolean;
  /** How often the tier has stepped down. */
  steps: number;
}

interface Run {
  /** How long a frame takes on this device. */
  device: (moment: Moment) => number;
  /** Whether something moves. */
  moves: (at: number) => boolean;
  /** Called before every frame. */
  onFrame?: (monitor: Monitor, at: number) => void;
  seconds?: number;
}

const FAST = 1000 / 60;
const CAPPED = 1000 / 30;

/** Two seconds of turning, then one of rest. */
const nowAndThen = (at: number) => at % 3000 < 2000;
const never = () => false;
const always = () => true;

/** Too slow for its tier, moving or not, until it steps down. */
const slow = ({ drawn, steps }: Moment) => (drawn && steps === 0 ? 35 : FAST);
/** Too slow for every tier. */
const verySlow = ({ drawn }: Moment) => (drawn ? 100 : FAST);

/** Runs a device for a while and returns how often it stepped down. */
const stepsOf = ({ device, moves, onFrame, seconds = 40 }: Run) => {
  let steps = 0;
  const monitor = createMonitor((severe) => {
    steps += severe ? 2 : 1;
  });
  let at = 0;
  for (let index = 0; at < seconds * 1000; index += 1) {
    onFrame?.(monitor, at);
    const moving = moves(at);
    // Not from zero: the clock of a page has run for a while when the scene starts.
    const drawn = monitor.frame(5000 + at, moving);
    at += device({ at, drawn, index, moving, steps });
  }
  return steps;
};

describe("a device that keeps up stays on its tier", () => {
  test("a steady 60 Hz", () => {
    expect(stepsOf({ device: () => FAST, moves: nowAndThen })).toBe(0);
  });

  test("120 Hz, and 120 Hz that drops to 70 frames a second", () => {
    expect(stepsOf({ device: () => FAST / 2, moves: nowAndThen })).toBe(0);
    expect(
      stepsOf({
        device: ({ moving }) => (moving ? 1000 / 70 : FAST / 2),
        moves: nowAndThen,
      })
    ).toBe(0);
  });

  test("a display capped at 30 from the start", () => {
    expect(stepsOf({ device: () => CAPPED, moves: nowAndThen })).toBe(0);
    expect(stepsOf({ device: () => CAPPED, moves: never })).toBe(0);
  });

  test("a cap that begins during the visit", () => {
    expect(
      stepsOf({
        device: ({ at }) => (at < 10_300 ? FAST : CAPPED),
        moves: nowAndThen,
      })
    ).toBe(0);
  });

  test("a cap that is lifted", () => {
    expect(
      stepsOf({
        device: ({ at }) => (at < 15_300 ? CAPPED : FAST),
        moves: nowAndThen,
      })
    ).toBe(0);
  });

  test("a stall of 500 ms now and then", () => {
    expect(
      stepsOf({
        device: ({ index }) => (index % 100 === 99 ? 500 : FAST),
        moves: nowAndThen,
      })
    ).toBe(0);
  });

  test("three noisy seconds, whenever they come", () => {
    for (const noise of [[22, 48, 31, 27, 55, 36], [35], [90, 70, 100]]) {
      for (const moves of [never, always, nowAndThen]) {
        for (let from = 2000; from < 9000; from += 10) {
          const steps = stepsOf({
            device: ({ at, index }) =>
              at >= from && at < from + 3000
                ? (noise[index % noise.length] ?? 0)
                : FAST,
            moves,
            seconds: 25,
          });
          expect(steps).toBe(0);
        }
      }
    }
  });

  test("a device kept busy by something else, drawing or not", () => {
    const noise = [22, 48, 31, 27, 55, 36];
    expect(
      stepsOf({
        device: ({ index }) => noise[index % noise.length] ?? 0,
        moves: nowAndThen,
      })
    ).toBe(0);
  });
});

describe("a device that is too slow steps down", () => {
  test("slow only while something turns", () => {
    expect(
      stepsOf({
        device: ({ drawn, moving, steps }) =>
          drawn && moving && steps === 0 ? 35 : FAST,
        moves: nowAndThen,
      })
    ).toBe(1);
  });

  test("slow at rest as well, and fast once nothing is drawn", () => {
    expect(stepsOf({ device: slow, moves: nowAndThen })).toBe(1);
    expect(stepsOf({ device: slow, moves: never })).toBe(1);
  });

  test("very slow: down to the lowest tier, and no further", () => {
    expect(stepsOf({ device: verySlow, moves: nowAndThen })).toBe(2);
  });

  test("very slow: it does not stop at the tier between", () => {
    const calls: boolean[] = [];
    const monitor = createMonitor((severe) => {
      calls.push(severe);
    });
    let now = 5000;
    for (let index = 0; index < 400; index += 1) {
      now += monitor.frame(now, nowAndThen(now)) ? 100 : FAST;
    }
    expect(calls).toEqual([true]);
  });

  test("slow on top of a capped display", () => {
    expect(
      stepsOf({
        device: ({ drawn, steps }) => (drawn && steps === 0 ? 66 : CAPPED),
        moves: nowAndThen,
      })
    ).toBe(1);
  });

  test("slow while turning, after a cap was learned and lifted", () => {
    expect(
      stepsOf({
        device: ({ at, drawn, moving, steps }) => {
          if (at < 12_000) {
            return CAPPED;
          }
          return drawn && moving && steps === 0 ? 40 : FAST;
        },
        moves: nowAndThen,
      })
    ).toBe(1);
  });
});

describe("the probe waits for rest", () => {
  test("someone who never rests sees no frame left out", () => {
    let leftOut = 0;
    const steps = stepsOf({
      device: (moment) => {
        leftOut += moment.drawn ? 0 : 1;
        return slow(moment);
      },
      moves: always,
    });
    expect(steps).toBe(0);
    expect(leftOut).toBe(0);
  });

  test("motion that starts during a probe is drawn, and the next rest probes again", () => {
    let probing = false;
    let interrupted = false;
    const steps = stepsOf({
      device: (moment) => {
        if (interrupted && moment.moving) {
          expect(moment.drawn).toBe(true);
        }
        interrupted ||= probing;
        probing = !moment.drawn;
        return slow(moment);
      },
      // The first probe is met by a second and a half of motion.
      moves: (at) => (probing && !interrupted) || at % 3000 < 1500,
    });
    expect(interrupted).toBe(true);
    expect(steps).toBe(1);
  });

  test("a hold during a probe ends it, and a later one still finds the device slow", () => {
    let held = 0;
    let probing = false;
    let drawnAfterHold: boolean | undefined;
    const steps = stepsOf({
      device: (moment) => {
        if (held === 1 && drawnAfterHold === undefined) {
          drawnAfterHold = moment.drawn;
        }
        probing = !moment.drawn;
        return slow(moment);
      },
      moves: never,
      onFrame: (monitor) => {
        if (probing && held === 0) {
          held += 1;
          monitor.hold();
        }
      },
    });
    expect(held).toBe(1);
    expect(drawnAfterHold).toBe(true);
    expect(steps).toBe(1);
  });
});

test("a hold clears the blame: a hiccup after it is no reason to step down", () => {
  let heldAt: number | undefined;
  let probing = false;
  let probed = false;
  const steps = stepsOf({
    device: ({ at, drawn }) => {
      // The first frame that is drawn after a probe ends it, and it found the drawing slow.
      probed ||= probing && drawn;
      probing = !drawn;
      if (heldAt === undefined) {
        return drawn ? 35 : FAST;
      }
      return at < heldAt + 2500 ? 35 : FAST;
    },
    moves: never,
    onFrame: (monitor, at) => {
      if (probed && heldAt === undefined) {
        heldAt = at;
        monitor.hold();
      }
    },
  });
  expect(heldAt).toBeDefined();
  expect(steps).toBe(0);
});

describe("a page without a frame loop", () => {
  const MS = 700;
  const SETTLE_MS = 500;
  const original = globalThis.requestAnimationFrame;
  const originalCancel = globalThis.cancelAnimationFrame;
  const request = mock<typeof requestAnimationFrame>(() => 1);
  let now = 0;
  /** Frames that were asked for and have run. */
  let played = 0;

  beforeEach(() => {
    now = 5000;
    played = 0;
    request.mockClear();
    globalThis.requestAnimationFrame = request;
    globalThis.cancelAnimationFrame = () => {
      // Every frame that was asked for has run by the time a watch is stopped.
    };
  });
  afterEach(() => {
    globalThis.requestAnimationFrame = original;
    globalThis.cancelAnimationFrame = originalCancel;
  });

  /** Runs frames until no more are asked for. */
  const play = (lengthOf: () => number) => {
    for (; played < request.mock.calls.length; played += 1) {
      request.mock.calls[played]?.[0](now);
      now += lengthOf();
    }
  };

  const watchCard = (
    monitor: Monitor,
    heldMs: number,
    lengthOf: (sinceStart: number) => number
  ) => {
    const from = now;
    const stop = watchMotion(monitor, {
      isHeld: () => now - from < heldMs,
      ms: MS,
      settleMs: SETTLE_MS,
    });
    play(() => lengthOf(now - from));
    stop();
  };

  /** Swipes twenty cards, held for `heldMs` each, and returns how often it stepped down. */
  const swipe = (
    frameAfter: (sinceStart: number, steps: number) => number,
    heldMs = 0
  ) => {
    let steps = 0;
    const monitor = createMonitor(() => {
      steps += 1;
    });
    const lengthOf = (sinceStart: number) => frameAfter(sinceStart, steps);
    for (let card = 0; card < 20; card += 1) {
      watchCard(monitor, heldMs, lengthOf);
      now += 700;
    }
    return steps;
  };

  test("a weak device steps down, though it is slow while things settle too", () => {
    for (const heldMs of [0, 2000]) {
      const movingMs = Math.max(MS, heldMs);
      const steps = swipe((sinceStart, stepped) => {
        if (stepped > 0 || sinceStart >= movingMs + SETTLE_MS) {
          return FAST;
        }
        return sinceStart < movingMs ? 35 : 30;
      }, heldMs);
      expect(steps).toBe(1);
    }
  });

  test("the grace runs from the start of the page, not from the first swipe", () => {
    const calls = [0, 0];
    // The page has been there for 15 seconds, or it only tells of its first swipe.
    for (const [index, startedAt] of [5000, undefined].entries()) {
      const monitor = createMonitor(() => {
        calls[index] = (calls[index] ?? 0) + 1;
      }, startedAt);
      now = 20_000;
      for (let card = 0; card < 4; card += 1) {
        watchCard(monitor, 1500, (since) => (since < 2000 ? 35 : FAST));
        now += 100;
      }
    }
    expect(calls).toEqual([1, 0]);
  });

  test("a good device and a capped display stay", () => {
    expect(swipe(() => FAST)).toBe(0);
    expect(swipe(() => CAPPED)).toBe(0);
  });

  test("a held card moves until it is let go, and settling is neither motion nor rest", () => {
    const seen: { at: number; moving: boolean }[] = [];
    let pauses = 0;
    watchCard(
      {
        frame: (at, moving) => {
          seen.push({ at, moving });
          return true;
        },
        hold: () => {
          throw new Error("Not its business");
        },
        needsRest: () => false,
        pause: () => {
          pauses += 1;
        },
      },
      5000,
      () => 10
    );
    const moved = seen.filter(({ moving }) => moving);
    expect(moved).toHaveLength(500);
    expect(moved.at(-1)?.at).toBe(9990);
    expect(seen.slice(500)).toEqual([{ at: 10_490, moving: false }]);
    expect(pauses).toBeGreaterThan(0);
  });
});
