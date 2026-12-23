/*
 * Picks an effect tier for the device so full effects run on capable hardware and lighter
 * versions of the same effects run on weaker phones or slower browsers. Starts from static
 * hardware hints and steps down when the frames of a theme change run late.
 */

export type EffectTier = "high" | "mid" | "low";

const STORAGE_KEY = "stocklist-theme-tier";

const TIER_RANK: Record<EffectTier, number> = {
  high: 2,
  low: 0,
  mid: 1,
};

/** The frame interval of a 60 Hz display: the shortest one the budgets are worked out from. */
const FRAME_60HZ_MS = 1000 / 60;
/** No display is slower than this. A longer frame while idle is the device, not its screen. */
const MAX_REFRESH_MS = 1000 / 24;
/** Idle frames timed to learn the display's interval. */
const REFRESH_SAMPLES = 10;

// The budgets, as multiples of the display's frame interval: 28, 24 and 40 ms at 60 Hz.
/** A frame longer than this is late. */
const LATE_FRAME = 1.7;
/** A change whose average frame is longer than this ran late. */
const MAX_AVG_FRAME = 1.45;
/** An average frame longer than this steps straight down to low: the next tap is smooth. */
const SEVERE_AVG_FRAME = 2.4;
/** So long as this share of its frames ran late. One stall makes a long average by itself. */
const SEVERE_LATE_RATIO = 0.5;
/**
 * A change with this share of late frames ran late: three in twenty. A few stray ones, from
 * a garbage collection or another program, do not make it so.
 */
const MAX_LATE_RATIO = 0.15;
/** Frames have to add up to this long to be judged at all. */
const MIN_SAMPLED_MS = 300;
/**
 * Changes in a row that have to run late for the tier to step down. One alone can be the
 * page's doing, not the device's: fonts arriving, or a cap on the display that began since
 * it was last measured.
 */
const LATE_RUNS = 2;

export const isEffectTier = (value: unknown): value is EffectTier =>
  value === "high" || value === "mid" || value === "low";

const readSessionTier = (): EffectTier | undefined => {
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    return isEffectTier(saved) ? saved : undefined;
  } catch {
    return undefined;
  }
};

const saveSessionTier = (tier: EffectTier) => {
  try {
    sessionStorage.setItem(STORAGE_KEY, tier);
  } catch {
    // Storage is blocked: the stepped-down tier lasts for this page lifetime only.
  }
};

export const readDeviceMemory = (): number | undefined => {
  if (
    "deviceMemory" in navigator &&
    typeof navigator.deviceMemory === "number"
  ) {
    return navigator.deviceMemory;
  }
  return undefined;
};

const detectInitialTier = (): EffectTier => {
  const cores = navigator.hardwareConcurrency || 0;
  const memory = readDeviceMemory();
  const dpr = window.devicePixelRatio || 1;

  if (
    (memory !== undefined && memory <= 2) ||
    (cores > 0 && cores <= 2) ||
    (cores > 0 && cores <= 4 && memory !== undefined && memory <= 4 && dpr >= 2)
  ) {
    return "low";
  }

  // A core count of four on its own decides nothing: Safari reports four on every iPhone,
  // the fastest included, and has no `deviceMemory`. Such a device starts on the full effect
  // and steps down if its frames run late.
  if (memory !== undefined && memory <= 4) {
    return "mid";
  }

  return "high";
};

let currentTier: EffectTier | undefined;
const listeners = new Set<() => void>();

export const getEffectTier = (): EffectTier => {
  if (!currentTier) {
    const detected = detectInitialTier();
    const saved = readSessionTier();
    currentTier =
      saved && TIER_RANK[saved] < TIER_RANK[detected] ? saved : detected;
  }
  return currentTier;
};

export const subscribeEffectTier = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const setTier = (next: EffectTier) => {
  if (currentTier === next) {
    return;
  }
  currentTier = next;
  saveSessionTier(next);
  for (const listener of listeners) {
    listener();
  }
};

/** The display's frame interval, once it has been measured. */
let refreshInterval: number | undefined;
/** Goes up when a measurement starts and when one has to be given up: only the newest counts. */
let measurement = 0;
let watchingVisibility = false;

/**
 * Whether the page has a canvas of its own, besides the one a theme change lays over it. The
 * carousel draws on one all the time, so the page is never idle.
 */
const isDrawing = () =>
  document.querySelector("canvas:not(.theme-cast)") !== null;

/**
 * Times a few frames while the page is idle to learn the display's own frame interval. Where
 * the browser caps frames to save power (Safari does, at 30 a second, in Low Power Mode),
 * every frame of a theme change is that long however light the effect is, and stepping the
 * tier down would only make it look worse.
 *
 * It is measured again after every theme change and whenever the page comes back into view,
 * since such a cap comes and goes. A measurement that a theme change cuts into is given up.
 *
 * On a page that is drawing there is none: a weak device's slow frames would pass for a slow
 * display. The last one is dropped as well, so theme changes there are not judged. Their
 * frames are the drawing's as much as their own.
 */
export const measureRefreshInterval = () => {
  // Nothing is judged on the lowest tier.
  if (getEffectTier() === "low") {
    return;
  }
  if (!watchingVisibility) {
    watchingVisibility = true;
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        measureRefreshInterval();
      }
    });
  }

  measurement += 1;
  if (isDrawing()) {
    refreshInterval = undefined;
    return;
  }
  const run = measurement;
  const deltas: number[] = [];
  let prev = 0;
  const tick = (now: number) => {
    // A hidden page gets no frames, or slow ones. The carousel may have come since.
    if (run !== measurement || document.hidden || isDrawing()) {
      return;
    }
    if (prev !== 0) {
      deltas.push(now - prev);
    }
    prev = now;
    if (deltas.length < REFRESH_SAMPLES) {
      requestAnimationFrame(tick);
      return;
    }
    // The third shortest: the display shows in the fastest frames, and one or two come early.
    deltas.sort((a, b) => a - b);
    // A faster display gets no stricter budget: 60 frames a second is smooth on any of them.
    refreshInterval = Math.min(
      MAX_REFRESH_MS,
      Math.max(FRAME_60HZ_MS, deltas[2] ?? FRAME_60HZ_MS)
    );
  };
  requestAnimationFrame(tick);
};

let lateRuns = 0;

/**
 * Judges the frame intervals of one theme change against the display's own interval. Steps
 * down one tier when two changes in a row ran late, or straight to low when one ran very late.
 */
const judgeFrames = (deltas: readonly number[]) => {
  const tier = getEffectTier();
  // Without a measurement of the display there is nothing to hold the frames against. One is
  // taken after every change, this one included, unless the page is drawing.
  if (tier === "low" || refreshInterval === undefined) {
    return;
  }

  let total = 0;
  let late = 0;
  for (const delta of deltas) {
    total += delta;
    if (delta > refreshInterval * LATE_FRAME) {
      late += 1;
    }
  }
  // Too little to go by. A device so slow that it drew only a frame or two is still judged:
  // the time before the first frame and after the last one is counted, so the intervals of
  // a change that ran to its end add up to its whole length.
  if (total < MIN_SAMPLED_MS) {
    return;
  }

  const avg = total / deltas.length;
  const lateRatio = late / deltas.length;
  if (
    avg > refreshInterval * SEVERE_AVG_FRAME &&
    lateRatio >= SEVERE_LATE_RATIO
  ) {
    lateRuns = 0;
    setTier("low");
    return;
  }
  if (lateRatio < MAX_LATE_RATIO && avg <= refreshInterval * MAX_AVG_FRAME) {
    lateRuns = 0;
    return;
  }
  lateRuns += 1;
  if (lateRuns >= LATE_RUNS) {
    lateRuns = 0;
    setTier(tier === "high" ? "mid" : "low");
  }
};

export interface FrameSampler {
  /** Stops sampling without judging the frames: for a change that did not run to its end. */
  cancel: () => void;
  /** Stops sampling and judges the frames. */
  finish: () => void;
}

const NOOP_SAMPLER: FrameSampler = {
  cancel: () => {
    // Already at the lowest tier, so no frame sampling is needed.
  },
  finish: () => {
    // Already at the lowest tier, so no frame sampling is needed.
  },
};

/**
 * Times the frames of a theme change from `startedAt`, on the clock of `performance.now()`.
 * It is started once the change is on screen, so the frame in which the browser takes its
 * pictures of the page is left out.
 */
export const startFrameSampler = (startedAt: number): FrameSampler => {
  if (getEffectTier() === "low") {
    return NOOP_SAMPLER;
  }
  // A measurement of the display in flight would time this change's frames instead.
  measurement += 1;

  const deltas: number[] = [];
  let prev = startedAt;
  let frameId = 0;
  let active = true;

  const tick = (now: number) => {
    deltas.push(Math.max(0, now - prev));
    prev = now;
    frameId = requestAnimationFrame(tick);
  };

  const stop = () => {
    if (!active) {
      return;
    }
    active = false;
    cancelAnimationFrame(frameId);
    document.removeEventListener("visibilitychange", stop);
    // The change is out of the way: the display is measured afresh for the next one.
    measureRefreshInterval();
  };

  frameId = requestAnimationFrame(tick);
  // A tab that is hidden or shown part of the way gets no frames, or slow ones, for reasons
  // that have nothing to do with the device.
  document.addEventListener("visibilitychange", stop);

  return {
    cancel: stop,
    finish: () => {
      if (!active) {
        return;
      }
      deltas.push(Math.max(0, performance.now() - prev));
      stop();
      judgeFrames(deltas);
    },
  };
};
