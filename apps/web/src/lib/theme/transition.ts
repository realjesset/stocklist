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
 * dither skin (dissolve.ts). `data-theme-fx` is on <html> for as long as a change is being
 * made; styles.css goes by it.
 */

/** Stops the change that is playing, if any. */
let stopRunning: (() => void) | undefined;
/** The newest change: an older one that ends late must not undo what it set on <html>. */
let latestTransition: ViewTransition | undefined;
/** Told once no change is playing. */
const settleWaiters = new Set<() => void>();

/** Calls `settled` once no theme change is playing: at once if none is. */
export const whenThemeSettles = (settled: () => void) => {
  if (latestTransition) {
    settleWaiters.add(settled);
  } else {
    settled();
  }
};

/**
 * How much of an effect's time has to have gone by for its frames to be judged. A change
 * that the browser ended early says nothing about the device.
 */
const FULL_RUN = 0.9;

const NO_OFFSET: Point = { x: 0, y: 0 };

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
  root.dataset.themeFx = "";
  applySelected();
  // Measuring makes the browser work the new styles out now, under the freeze.
  root.getBoundingClientRect();
  delete root.dataset.themeFx;
};

/**
 * Where the page's top left corner lies in the transition's picture of the page. The pictures
 * cover the whole window, which on a phone takes in the strip under the browser's address
 * bar, so a point on the page is that much further into them. The browser places the
 * switcher's own picture by the same measure, and it is read from there.
 */
const pictureOffset = (): Point => {
  const switcher = document.querySelector("[data-theme-switcher]");
  if (!switcher) {
    return NO_OFFSET;
  }
  const { transform } = getComputedStyle(
    document.documentElement,
    "::view-transition-group(theme-switcher)"
  );
  if (!transform.startsWith("matrix")) {
    return NO_OFFSET;
  }
  const placed = new DOMMatrixReadOnly(transform);
  const box = switcher.getBoundingClientRect();
  return { x: placed.e - box.left, y: placed.f - box.top };
};

/**
 * Plays a theme change with an effect, and clears up after it however it ends: run to the
 * end, stopped by a newer change, or skipped by the browser (a hidden tab, a resized window).
 * Returns what stops it.
 */
const runTransition = (effect: ThemeEffect) => {
  const root = document.documentElement;
  root.dataset.themeFx = "";

  /** Stopped from here, by a newer change. */
  let stopped = false;
  /** Over, whatever ended it. */
  let ended = false;
  let animations: Animation[] = [];
  let sampler: FrameSampler | undefined;

  const cleanUp = () => {
    sampler?.cancel();
    // They fill forwards, so they would otherwise stay on <html> and clip the next change.
    for (const animation of animations) {
      animation.cancel();
    }
    animations = [];
    effect.stop();
  };

  // The browser makes this call even for a change that is already over, and before it takes
  // the old picture for the next one. So a change that a newer one stopped does nothing here:
  // the newer one applies the theme, after its own old picture is taken.
  const transition = document.startViewTransition(() => {
    if (stopped) {
      return;
    }
    applySelected();
    if (ended) {
      // The browser skipped it before this call. There are no pictures to hide the page's
      // controls changing, so their styles are worked out now, while the freeze is still on.
      // Its overlay has been cleared away and stays off the page: a stray canvas would hold
      // its transition name, and every later change would fail.
      root.getBoundingClientRect();
      return;
    }
    // Put on the page here, at the swap, so that the old picture is taken without it.
    if (effect.overlay) {
      document.body.append(effect.overlay);
    }
  });
  latestTransition = transition;

  const play = async () => {
    try {
      // It is turned down when the change is skipped before it shows.
      const shown = await transition.ready.then(() => true).catch(() => false);
      if (!shown || stopped) {
        return;
      }
      const startedAt = performance.now();
      animations = effect.play(startedAt, pictureOffset());
      sampler = startFrameSampler(startedAt);
      await transition.finished;
      if (performance.now() - startedAt >= effect.duration * FULL_RUN) {
        sampler.finish();
      }
    } finally {
      ended = true;
      cleanUp();
      // A change the browser skipped still has the call above to come. Until it has been
      // made this stays the change that a newer one stops, and <html> stays marked.
      await transition.updateCallbackDone.catch(() => {
        // What it threw is reported through `finished`.
      });
      if (transition === latestTransition) {
        delete root.dataset.themeFx;
        latestTransition = undefined;
        stopRunning = undefined;
        // Cleared first: one of them may start a change, and wait for that one in turn.
        const waiters = [...settleWaiters];
        settleWaiters.clear();
        for (const settled of waiters) {
          settled();
        }
      }
    }
  };
  void play();

  return () => {
    stopped = true;
    transition.skipTransition();
    cleanUp();
  };
};

/** The dissolve into a dither theme, from `origin`. Nothing where it cannot be drawn. */
const dissolveInto = (next: Theme, origin: Point): ThemeEffect | undefined => {
  const colors = ditherColors(next.mode);
  const dissolve = colors && createDissolve({ colors, origin });
  // The backdrop keeps moving under the dissolve, except on the lightest tier, where every
  // frame it drew would be one taken from the dissolve.
  if (!dissolve || getEffectTier() !== "low") {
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
  // Read now, so that the first tap does not stop to work out styles for them.
  ditherColors("light");
  ditherColors("dark");
  warmCast();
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

  const effect =
    next.skin === "dither" ? dissolveInto(next, origin) : createCast(origin);
  if (!effect) {
    // The effect is decoration: where it cannot be drawn, the theme changes without it.
    applyAtOnce();
    return;
  }
  stopRunning = runTransition(effect);
};
