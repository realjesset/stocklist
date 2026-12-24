/*
 * Picks an effect tier for the theme change, so that the full effect runs on capable hardware
 * and a lighter version of it on weaker phones or slower browsers. Every device starts on the
 * full effect and steps down when the frames of a theme change run late: what a device says
 * about its cores and memory decides nothing, as in effects/quality.ts. A tier that the address
 * holds the device to (effects/forced.ts) holds here as well, and is not judged. The numbers it
 * goes by are in effects/tuning.ts.
 */

import { THEME_TIER_KEY, getForced, isEffectTier } from "@/lib/effects/forced";
import type { EffectTier } from "@/lib/effects/forced";
import { TUNING } from "@/lib/effects/tuning";

const { display, theme } = TUNING;

const readSessionTier = (): EffectTier | undefined => {
  try {
    const saved = sessionStorage.getItem(THEME_TIER_KEY);
    return isEffectTier(saved) ? saved : undefined;
  } catch {
    return undefined;
  }
};

const saveSessionTier = (tier: EffectTier) => {
  try {
    sessionStorage.setItem(THEME_TIER_KEY, tier);
  } catch {
    // Storage is blocked: the stepped-down tier lasts for this page lifetime only.
  }
};

let currentTier: EffectTier | undefined;
const listeners = new Set<() => void>();

export const getThemeTier = (): EffectTier => {
  // The address is read first: it may ask to forget what the session remembers.
  currentTier ??= getForced() ?? readSessionTier() ?? "high";
  return currentTier;
};

/** Whether the frames of a theme change can still move the tier: not the lowest, nor a held one. */
const isJudged = () => getForced() === undefined && getThemeTier() !== "low";

export const subscribeThemeTier = (listener: () => void) => {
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
 * since such a cap comes and goes. What was measured before is dropped at once: a cap may have
 * begun since, and a change that cuts into the new measurement would be held against the
 * interval of a display that is no more. Such a change is not judged.
 *
 * On a page that is drawing there is no measurement: a weak device's slow frames would pass
 * for a slow display. Theme changes there are not judged either. Their frames are the
 * drawing's as much as their own.
 */
export const measureRefreshInterval = () => {
  if (!isJudged()) {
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
  refreshInterval = undefined;
  if (isDrawing()) {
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
    if (deltas.length < theme.refreshSamples) {
      requestAnimationFrame(tick);
      return;
    }
    // The third shortest: the display shows in the fastest frames, and one or two come early.
    deltas.sort((a, b) => a - b);
    // A faster display gets no stricter budget: 60 frames a second is smooth on any of them.
    refreshInterval = Math.min(
      display.ceilingMs,
      Math.max(display.floorMs, deltas[2] ?? display.floorMs)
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
  const tier = getThemeTier();
  // Without a measurement of the display there is nothing to hold the frames against: none
  // was finished since the last change, or the page is drawing. One is taken after every
  // change, this one included.
  if (!isJudged() || refreshInterval === undefined) {
    return;
  }

  let total = 0;
  let late = 0;
  for (const delta of deltas) {
    total += delta;
    if (delta > refreshInterval * theme.lateFrame) {
      late += 1;
    }
  }
  // Too little to go by. A device so slow that it drew only a frame or two is still judged:
  // the time before the first frame and after the last one is counted, so the intervals of
  // a change that ran to its end add up to its whole length.
  if (total < theme.minSampledMs) {
    return;
  }

  const avg = total / deltas.length;
  const lateRatio = late / deltas.length;
  if (
    avg > refreshInterval * theme.severeAverage &&
    lateRatio >= theme.severeShare
  ) {
    lateRuns = 0;
    setTier("low");
    return;
  }
  if (
    lateRatio < theme.lateShare &&
    avg <= refreshInterval * theme.slowAverage
  ) {
    lateRuns = 0;
    return;
  }
  lateRuns += 1;
  if (lateRuns >= theme.lateRuns) {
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
    // Nothing is judged, so no frames are sampled.
  },
  finish: () => {
    // Nothing is judged, so no frames are sampled.
  },
};

/**
 * Times the frames of a theme change from `startedAt`, on the clock of `performance.now()`.
 * It is started once the change is on screen, so the frame in which the browser takes its
 * pictures of the page is left out.
 */
export const startFrameSampler = (startedAt: number): FrameSampler => {
  if (!isJudged()) {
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
      // Before the display is measured afresh, which drops the interval they are held against.
      judgeFrames(deltas);
      stop();
    },
  };
};
