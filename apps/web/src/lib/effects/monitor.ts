import { TUNING } from "./tuning";

/*
 * Tells from the times of frames whether the device keeps up. Slow frames alone do not say:
 * Safari in Low Power Mode and Chrome's Energy Saver cap the display at 30 frames a second,
 * and those are as long however little is drawn. So before the tier steps down there is a
 * probe: for a few frames nothing is drawn. If they come fast, and those after it are slow
 * again, the drawing is the cause. Without the second half a burst of work by another program
 * that ends just before the probe would be taken for it.
 */

export interface Monitor {
  /**
   * Call first in every animation frame. `moving`: something turns, flies or is held. False:
   * draw nothing this frame, a probe is on.
   */
  frame: (now: number, moving: boolean) => boolean;
  /**
   * Forgets all it holds against the device and judges nothing for a while: after a resize, a
   * return to the tab, a tier change.
   */
  hold: () => void;
  /** It has seen enough slow frames, and waits for rest to probe or to step, or is probing. */
  needsRest: () => boolean;
  /** The frame loop stops here: the time until the next frame is not the length of one. */
  pause: () => void;
}

/** Frames of one kind, moving or at rest: a second of the one says nothing about the other. */
interface Bucket {
  deltas: number[];
  /** Severely slow windows in a row. */
  severe: number;
  /** Slow windows in a row, the severe ones included. */
  slow: number;
  total: number;
}

interface Probe {
  /** Frames left out so far. */
  frames: number;
  samples: number[];
}

type Verdict = "good" | "severe" | "slow";

const { display, probe: probing, steps, window: judging } = TUNING;

const createBucket = (): Bucket => ({
  deltas: [],
  severe: 0,
  slow: 0,
  total: 0,
});

const empty = (bucket: Bucket) => {
  bucket.deltas.length = 0;
  bucket.total = 0;
};

/** Leaves `values` sorted. */
const medianOf = (values: number[]) => {
  values.sort((a, b) => a - b);
  return values[Math.floor(values.length / 2)] ?? 0;
};

const judge = ({ deltas, total }: Bucket, interval: number): Verdict => {
  let late = 0;
  for (const delta of deltas) {
    if (delta > interval * judging.lateFrame) {
      late += 1;
    }
  }
  const average = total / deltas.length / interval;
  const share = late / deltas.length;
  if (average > judging.severeAverage && share >= judging.severeShare) {
    return "severe";
  }
  return average > judging.slowAverage && share >= judging.lateShare
    ? "slow"
    : "good";
};

/**
 * Calls `onSlow` when the drawing is what makes the frames late, and says whether they were
 * severely so: one tier less would not help then. `startedAt` is for a page without a frame
 * loop: the grace runs from there, and not from the first motion, which may come much later.
 */
export const createMonitor = (
  onSlow: (severe: boolean) => void,
  startedAt?: number
): Monitor => {
  const atRest = createBucket();
  const inMotion = createBucket();

  /** The display's frame interval, as far as is known. */
  let interval = display.floorMs;
  let last: number | undefined;
  /** Whether things moved in the frame at `last`: the time since then was spent on that one. */
  let wasMoving = false;
  /** How long to judge nothing, counted from the next frame. */
  let quiet = startedAt === undefined ? judging.graceMs : 0;
  let quietUntil = startedAt === undefined ? 0 : startedAt + judging.graceMs;

  /** Has had enough slow windows in a row. */
  let blamed: Bucket | undefined;
  let probe: Probe | undefined;
  /** The frames of a probe came fast. The next window tells whether that was a coincidence. */
  let fastUndrawn = false;
  /** It was not: the tier steps down at the next rest, where the change is not seen. */
  let guilty = false;
  /** The window that confirmed it was a severe one. */
  let guiltySevere = false;
  let retryAt = 0;
  let unclear = 0;
  let stepped = 0;

  const acquit = () => {
    blamed = undefined;
    fastUndrawn = false;
    guilty = false;
    unclear = 0;
    for (const bucket of [atRest, inMotion]) {
      empty(bucket);
      bucket.severe = 0;
      bucket.slow = 0;
    }
  };

  const pause = () => {
    last = undefined;
    probe = undefined;
  };

  const hold = () => {
    quiet = Math.max(quiet, judging.holdMs);
    acquit();
    pause();
  };

  const canProbe = () =>
    blamed !== undefined &&
    !fastUndrawn &&
    last !== undefined &&
    last >= retryAt;

  const step = () => {
    const severe = guiltySevere;
    hold();
    stepped += severe ? steps : 1;
    onSlow(severe);
  };

  const closeWindow = (bucket: Bucket) => {
    // A cap that is lifted shows in the frames themselves: they cannot come early.
    if (interval > display.floorMs) {
      const median = medianOf(bucket.deltas);
      if (median < interval * display.fasterShare) {
        interval = Math.max(display.floorMs, median);
      }
    }
    const verdict = judge(bucket, interval);
    empty(bucket);
    bucket.slow = verdict === "good" ? 0 : bucket.slow + 1;
    bucket.severe = verdict === "severe" ? bucket.severe + 1 : 0;
    if (
      bucket.slow >= judging.slowWindows ||
      bucket.severe >= judging.severeWindows
    ) {
      blamed = bucket;
      guilty = fastUndrawn;
      guiltySevere = verdict === "severe";
    } else if (verdict === "good" && blamed === bucket) {
      blamed = undefined;
      fastUndrawn = false;
      guilty = false;
      unclear = 0;
    }
  };

  const count = (bucket: Bucket, passed: number) => {
    const delta = Math.min(passed, judging.clampMs);
    bucket.deltas.push(delta);
    bucket.total += delta;
    if (
      bucket.total >= judging.ms &&
      (bucket.deltas.length >= judging.minFrames ||
        judge(bucket, interval) === "severe")
    ) {
      closeWindow(bucket);
    }
  };

  const conclude = (samples: number[], now: number) => {
    const median = medianOf(samples);
    if (median < interval * probing.fast) {
      fastUndrawn = true;
      // The next window is to hold frames from after the probe alone.
      empty(atRest);
      empty(inMotion);
      return;
    }

    const middle = samples.slice(1, -1);
    const spread = (middle.at(-1) ?? 0) - (middle[0] ?? 0);
    const learned = Math.min(display.ceilingMs, median);
    // At the ceiling already, there is nothing to learn from an even longer one.
    if (spread <= median * probing.steady && learned > interval) {
      interval = learned;
      acquit();
      return;
    }

    // Something else keeps the device busy, so nothing is known about the drawing.
    retryAt = now + probing.retryMs;
    unclear += 1;
    if (unclear >= probing.maxUnclear) {
      acquit();
    }
  };

  /** One frame of a probe. False while it goes on. */
  const runProbe = (current: Probe, now: number, passed: number) => {
    if (current.frames > probing.drain) {
      current.samples.push(passed);
    }
    if (current.samples.length < probing.take) {
      current.frames += 1;
      return false;
    }
    probe = undefined;
    conclude(current.samples, now);
    return true;
  };

  const frame = (now: number, moving: boolean) => {
    if (stepped >= steps) {
      return true;
    }
    if (quiet > 0) {
      quietUntil = Math.max(quietUntil, now + quiet);
      quiet = 0;
    }
    const passed = last === undefined ? undefined : now - last;
    const bucket = wasMoving ? inMotion : atRest;
    last = now;
    wasMoving = moving;

    if (probe && passed !== undefined) {
      if (!moving) {
        return runProbe(probe, now, passed);
      }
      // Tried again at the next rest.
      probe = undefined;
      return true;
    }
    if (passed === undefined || now < quietUntil) {
      return true;
    }

    count(bucket, passed);
    if (moving) {
      return true;
    }
    if (guilty) {
      step();
      return true;
    }
    if (!canProbe()) {
      return true;
    }
    probe = { frames: 1, samples: [] };
    return false;
  };

  return {
    frame,
    hold,
    needsRest: () => probe !== undefined || guilty || canProbe(),
    pause,
  };
};

/**
 * For a page without a frame loop: feeds the monitor for `ms` of motion, and for as long as
 * something is held. The frames of the `settleMs` after it are left out: what still plays then
 * would pass for a slow display in a probe. After those comes the probe, if the monitor wants
 * one. Returns what stops it: call that before watching the next motion.
 */
export const watchMotion = (
  monitor: Monitor,
  {
    isHeld,
    ms,
    settleMs,
  }: { ms: number; settleMs: number; isHeld: () => boolean }
): (() => void) => {
  let request = 0;
  let startedAt: number | undefined;
  let movedAt = 0;

  const run = (now: number) => {
    startedAt ??= now;
    if (now - startedAt < ms || isHeld()) {
      movedAt = now;
      monitor.frame(now, true);
    } else if (now - movedAt < settleMs) {
      monitor.pause();
    } else {
      monitor.frame(now, false);
      if (!monitor.needsRest()) {
        monitor.pause();
        return;
      }
    }
    request = requestAnimationFrame(run);
  };
  request = requestAnimationFrame(run);

  return () => {
    cancelAnimationFrame(request);
    monitor.pause();
  };
};
