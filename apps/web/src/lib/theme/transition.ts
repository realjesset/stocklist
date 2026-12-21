import { pauseBackdrop } from "./backdrop";
import { createCast, warmCast } from "./cast";
import { createDissolve } from "./dissolve";
import type { Point, ThemeEffect } from "./effect";
import { ditherColors } from "./palette";
import { applyTheme, getThemeState, isSameTheme, selectTheme } from "./store";
import type { Theme } from "./store";
import {
  getEffectTier,
  measureRefreshInterval,
  startFrameSampler,
} from "./tier";
import type { FrameSampler } from "./tier";

/*
 * Both theme changes are view transitions: the browser keeps a picture of the page in the old
 * theme and lays the live page, in the new theme, over it. An effect decides how the new one
 * is uncovered: a cast shadow into the classic skin (cast.ts), a wave of dither dots into the
 * dither skin (dissolve.ts). `data-theme-fx` on <html> names the running effect for styles.css.
 */

/** Stops the change that is playing, if any. */
let stopRunning: (() => void) | undefined;
/** The newest change: an older one that ends late must not undo what it set on <html>. */
let latestTransition: ViewTransition | undefined;

/**
 * How much of an effect's time has to have gone by for its frames to be judged. A change
 * that the browser ended early says nothing about the device.
 */
const FULL_RUN = 0.9;

const applySelected = () => {
  applyTheme(getThemeState().selected);
};

/** Not for people who asked for less motion, nor where the browser has no view transitions. */
const canAnimate = () =>
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
  "startViewTransition" in document;

/**
 * Changes theme in one step. Transitions on the page's controls are held off while the new
 * styles are worked out, as they are during an animated change: a border that grows and
 * letters that spread apart are movement too.
 */
const applyAtOnce = () => {
  const root = document.documentElement;
  root.dataset.themeFx = "none";
  applySelected();
  // Measuring makes the browser work the new styles out now, under the freeze.
  root.getBoundingClientRect();
  delete root.dataset.themeFx;
};

/**
 * Plays a theme change with an effect, and clears up after it however it ends: run to the
 * end, stopped by a newer change, or skipped by the browser (a hidden tab, a resized window).
 * Returns what stops it.
 */
const runTransition = (effect: ThemeEffect) => {
  const root = document.documentElement;
  root.dataset.themeFx = effect.name;

  /** Stopped from here, by a newer change. */
  let stopped = false;
  /** Cleared up after, whatever ended it. */
  let ended = false;

  // The browser makes this call even for a change that is already over, and before it takes
  // the old picture for the next one. So a change that a newer one stopped does nothing here:
  // the newer one applies the theme, after its own old picture is taken. A change the browser
  // skipped still applies the theme, but its overlay has been cleared away and stays off the
  // page: a stray canvas would hold its transition name, and every later change would fail.
  const transition = document.startViewTransition(() => {
    if (stopped) {
      return;
    }
    applySelected();
    // Put on the page here, at the swap, so that the old picture is taken without it.
    if (effect.overlay && !ended) {
      document.body.append(effect.overlay);
    }
  });
  latestTransition = transition;

  let animations: Animation[] = [];
  let sampler: FrameSampler | undefined;

  const play = async () => {
    try {
      await transition.ready;
      if (stopped) {
        return;
      }
      const startedAt = performance.now();
      animations = effect.play(startedAt);
      sampler = startFrameSampler();
      await transition.finished;
      if (performance.now() - startedAt >= effect.duration * FULL_RUN) {
        sampler.finish();
      }
    } catch {
      // Skipped before it could start. The theme is applied all the same.
    } finally {
      ended = true;
      sampler?.cancel();
      // They fill forwards, so they would otherwise stay on <html> and clip the next change.
      for (const animation of animations) {
        animation.cancel();
      }
      effect.stop();
      if (transition === latestTransition) {
        delete root.dataset.themeFx;
        latestTransition = undefined;
        stopRunning = undefined;
      }
    }
  };
  void play();

  return () => {
    stopped = true;
    sampler?.cancel();
    transition.skipTransition();
    effect.stop();
  };
};

/** The dissolve into a dither theme, from `origin`. */
const dissolveInto = (next: Theme, origin: Point): ThemeEffect => {
  const dissolve = createDissolve({ colors: ditherColors(next.mode), origin });
  // The backdrop keeps moving under the dissolve, except on the lightest tier, where every
  // frame it drew would be one taken from the dissolve.
  if (getEffectTier() !== "low") {
    return dissolve;
  }
  const resumeBackdrop = pauseBackdrop();
  return {
    ...dissolve,
    stop: () => {
      dissolve.stop();
      resumeBackdrop();
    },
  };
};

let warmed = false;
let cancelPendingWarmup: (() => void) | undefined;

const cancelWarmup = () => {
  cancelPendingWarmup?.();
  cancelPendingWarmup = undefined;
};

const runWarmup = () => {
  cancelPendingWarmup = undefined;
  // Never run warmup work if a transition is already playing.
  if (stopRunning) {
    return;
  }
  warmed = true;
  measureRefreshInterval();
  try {
    // Read now, so that the first tap does not stop to work out styles for them.
    ditherColors("light");
    ditherColors("dark");
    warmCast();
  } catch {
    // No canvas to be had. The first change finds that out again and goes without its effect.
  }
};

/** Does, while the page is idle, what the first theme change would otherwise wait for. */
export const warmTransitions = () => {
  if (warmed || cancelPendingWarmup || !canAnimate()) {
    return;
  }
  if (typeof globalThis.requestIdleCallback === "function") {
    const id = globalThis.requestIdleCallback(runWarmup);
    cancelPendingWarmup = () => {
      globalThis.cancelIdleCallback(id);
    };
  } else {
    const id = setTimeout(runWarmup, 150);
    cancelPendingWarmup = () => {
      clearTimeout(id);
    };
  }
};

/**
 * Switches theme with the transition that belongs to the skin being entered: a wave of
 * dither dots for dither, a cast shadow for classic. `origin` is where it starts from.
 */
export const changeTheme = (next: Theme, origin: Point) => {
  cancelWarmup();
  stopRunning?.();
  stopRunning = undefined;
  selectTheme(next);

  if (isSameTheme(next, getThemeState().applied)) {
    return;
  }
  if (!canAnimate()) {
    applyAtOnce();
    return;
  }

  let effect: ThemeEffect;
  try {
    effect =
      next.skin === "dither" ? dissolveInto(next, origin) : createCast(origin);
  } catch {
    // The effect could not be set up: a browser that is out of canvas memory hands out no
    // drawing context. It is decoration, and the theme changes without it.
    applyAtOnce();
    return;
  }
  stopRunning = runTransition(effect);
};
