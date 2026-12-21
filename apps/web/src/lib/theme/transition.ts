import {
  BACKDROP_TOKEN_NAMES,
  pauseBackdrop,
  primeBackdropPalette,
  warmBackdrop,
} from "./backdrop";
import { createDissolve } from "./dissolve";
import type { DissolveColors } from "./dissolve";
import { readTokens, toRgb } from "./dither";
import { reachOf } from "./geometry";
import type { Point } from "./geometry";
import { applyTheme, getThemeState, isSameTheme, selectTheme } from "./store";
import type { Theme } from "./store";
import { getEffectTier, startFrameSampler, subscribeEffectTier } from "./tier";
import type { EffectTier, FrameSampler } from "./tier";

/*
 * Both theme changes are view transitions: the browser keeps a picture of the page in the old
 * theme and lays the live page, in the new theme, over it. Each effect decides how the new
 * one is uncovered. `data-theme-fx` on <html> names the running effect for styles.css.
 */

/** Stops the transition that is playing, if any. */
let stopRunning: (() => void) | undefined;
/** The newest transition: an older one that ends late must not undo what it set on <html>. */
let latestTransition: ViewTransition | undefined;

// A transition that was cut short may still reach its swap. It applies whatever is selected
// by then, so the document never ends on a theme the user has already moved on from.
const applySelected = () => {
  applyTheme(getThemeState().selected);
};

interface ThemePaletteSet {
  backdrop: readonly string[];
  dissolve: DissolveColors;
}

// One probe per (skin, mode) reads every token needed by the dissolve and the backdrop
// together so repeat taps never append a probe element or force a style flush.
const PROBE_TOKEN_NAMES = [
  "--background",
  "--foreground",
  ...BACKDROP_TOKEN_NAMES,
] as const;

const themePaletteCache = new Map<string, ThemePaletteSet>();

const readThemePalettes = (theme: Theme): ThemePaletteSet => {
  const key = `${theme.skin}:${theme.mode}`;
  const cached = themePaletteCache.get(key);
  if (cached) {
    return cached;
  }
  const sample = document.createElement("div");
  sample.dataset.skin = theme.skin;
  sample.className = theme.mode;
  sample.hidden = true;
  document.body.append(sample);
  const [
    background = "",
    foreground = "",
    deep = "",
    mid = "",
    bright = "",
    rim = "",
    dust = "",
  ] = readTokens(sample, PROBE_TOKEN_NAMES);
  sample.remove();

  const palettes: ThemePaletteSet = {
    backdrop: [deep, mid, bright, rim, dust],
    dissolve: { ink: foreground, mid, page: background },
  };
  themePaletteCache.set(key, palettes);
  if (theme.skin === "dither") {
    primeBackdropPalette(theme.mode, palettes.backdrop);
  }
  return palettes;
};

// Static shadow ring texture used by the classic transition. Drawn once at 2x (400x400 for a
// 200x200 CSS box) and scaled on the compositor via transform so no gradient repaints per frame.
const SHADOW_CSS_SIZE = 200;
const SHADOW_HALF = SHADOW_CSS_SIZE / 2;
const SHADOW_CANVAS_SIZE = SHADOW_CSS_SIZE * 2;
const SHADOW_INNER_RATIO = 0.85;

let cachedShadowCanvas: HTMLCanvasElement | undefined;

const getShadowCanvas = () => {
  if (cachedShadowCanvas) {
    return cachedShadowCanvas;
  }
  const canvas = document.createElement("canvas");
  canvas.className = "theme-cast";
  canvas.setAttribute("aria-hidden", "true");
  canvas.width = SHADOW_CANVAS_SIZE;
  canvas.height = SHADOW_CANVAS_SIZE;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("2D canvas is unavailable");
  }
  const radius = SHADOW_CANVAS_SIZE / 2;
  const inner = radius * SHADOW_INNER_RATIO;
  // Only the ring outside the inner circle is painted, and it is darkest right at that circle:
  // it is the edge of the new theme, and a gap there shows as a bright rim once scaled up.
  context.beginPath();
  context.rect(0, 0, SHADOW_CANVAS_SIZE, SHADOW_CANVAS_SIZE);
  context.arc(radius, radius, inner, 0, Math.PI * 2);
  context.clip("evenodd");
  const gradient = context.createRadialGradient(
    radius,
    radius,
    inner,
    radius,
    radius,
    radius
  );
  gradient.addColorStop(0, "rgb(0 0 0 / 0.32)");
  gradient.addColorStop(0.45, "rgb(0 0 0 / 0.14)");
  gradient.addColorStop(1, "rgb(0 0 0 / 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, SHADOW_CANVAS_SIZE, SHADOW_CANVAS_SIZE);
  cachedShadowCanvas = canvas;
  return canvas;
};

interface CastSpec {
  duration: number;
  shadow: boolean;
}

const CAST_SPECS: Record<EffectTier, CastSpec> = {
  high: { duration: 720, shadow: true },
  low: { duration: 420, shadow: false },
  mid: { duration: 600, shadow: true },
};

subscribeEffectTier(() => {
  if (!CAST_SPECS[getEffectTier()].shadow && cachedShadowCanvas) {
    cachedShadowCanvas.remove();
    cachedShadowCanvas.width = 0;
    cachedShadowCanvas.height = 0;
    cachedShadowCanvas = undefined;
  }
});

const CAST_EASING = "cubic-bezier(0.5, 0, 0.2, 1)";

const clearIfLatest = (transition: ViewTransition) => {
  if (transition === latestTransition) {
    latestTransition = undefined;
    stopRunning = undefined;
  }
};

/**
 * The classic change: the new theme opens in a circle from the origin via `clip-path`, with a
 * static cached shadow ring scaled on the compositor ahead of its edge (omitted on low tier).
 */
const castShadow = (origin: Point) => {
  const root = document.documentElement;
  const spec = CAST_SPECS[getEffectTier()];
  const reach = reachOf(origin);
  const shadow = spec.shadow ? getShadowCanvas() : undefined;

  root.dataset.themeFx = "cast";

  let stopped = false;

  // Appending the shadow inside the update callback avoids capturing an empty old snapshot.
  // The browser still makes this call for a change that was stopped before the swap; by then
  // the shadow belongs to no one and must stay off the page.
  const transition = document.startViewTransition(() => {
    applySelected();
    if (shadow && !stopped) {
      shadow.remove();
      document.body.append(shadow);
    }
  });
  latestTransition = transition;

  let reveal: Animation | undefined;
  let shadowAnim: Animation | undefined;
  let sampler: FrameSampler | undefined;

  const play = async () => {
    try {
      await transition.ready;
      const at = `at ${origin.x}px ${origin.y}px`;
      const timing: KeyframeAnimationOptions = {
        duration: spec.duration,
        easing: CAST_EASING,
        fill: "both",
      };
      reveal = root.animate(
        {
          clipPath: [`circle(0px ${at})`, `circle(${reach}px ${at})`],
        },
        { ...timing, pseudoElement: "::view-transition-new(root)" }
      );
      if (shadow) {
        const dx = origin.x - SHADOW_HALF;
        const dy = origin.y - SHADOW_HALF;
        const targetScale = reach / (SHADOW_HALF * SHADOW_INNER_RATIO);
        shadowAnim = root.animate(
          {
            transform: [
              `translate(${dx}px, ${dy}px) scale(0)`,
              `translate(${dx}px, ${dy}px) scale(${targetScale})`,
            ],
          },
          { ...timing, pseudoElement: "::view-transition-new(theme-cast)" }
        );
      }
      const startedAt = performance.now();
      reveal.startTime = startedAt;
      if (shadowAnim) {
        shadowAnim.startTime = startedAt;
      }
      sampler = startFrameSampler();
      await transition.finished;
      sampler.finish();
    } catch {
      // Skipped by a newer change: the theme is applied all the same.
      sampler?.cancel();
    } finally {
      reveal?.cancel();
      shadowAnim?.cancel();
      if (transition === latestTransition) {
        shadow?.remove();
        delete root.dataset.themeFx;
        clearIfLatest(transition);
      }
    }
  };
  void play();

  return () => {
    stopped = true;
    sampler?.cancel();
    shadow?.remove();
    transition.skipTransition();
  };
};

/**
 * The dither change: a ring of dither dots widens from the origin (dissolve.ts draws it), and
 * the new theme opens in a circle that stays under the solid middle of the ring.
 */
const sendDissolve = (next: Theme, origin: Point) => {
  const root = document.documentElement;
  // The backdrop keeps moving under the dissolve, except on the lightest tier, where every
  // frame it drew would be one taken from the dissolve.
  const resumeBackdrop =
    getEffectTier() === "low" ? pauseBackdrop() : undefined;
  const dissolve = createDissolve({
    colors: readThemePalettes(next).dissolve,
    origin,
  });
  root.dataset.themeFx = "dissolve";

  let stopped = false;

  // Appending the canvas inside the update callback skips taking an empty old-state snapshot.
  // Not for a change that was stopped before the swap: its canvas would stay for good, and
  // two canvases with one transition name make the browser drop every later change.
  const transition = document.startViewTransition(() => {
    applySelected();
    if (!stopped) {
      document.body.append(dissolve.canvas);
    }
  });
  latestTransition = transition;

  let reveal: Animation | undefined;
  let sampler: FrameSampler | undefined;

  const play = async () => {
    try {
      await transition.ready;
      reveal = dissolve.play(performance.now());
      sampler = startFrameSampler();
      await transition.finished;
      sampler.finish();
    } catch {
      // Skipped by a newer change: the theme is applied all the same.
      sampler?.cancel();
    } finally {
      // It fills forwards, so it would otherwise stay on <html> and clip the next change.
      reveal?.cancel();
      dissolve.stop();
      if (transition === latestTransition) {
        delete root.dataset.themeFx;
        clearIfLatest(transition);
      }
      resumeBackdrop?.();
    }
  };
  void play();

  return () => {
    stopped = true;
    sampler?.cancel();
    transition.skipTransition();
    dissolve.stop();
    resumeBackdrop?.();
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
  for (const mode of ["light", "dark"] as const) {
    const { dissolve } = readThemePalettes({ mode, skin: "dither" });
    // Resolved now, so that the dissolve never touches the 1x1 colour probe on the first tap.
    toRgb(dissolve.ink);
    toRgb(dissolve.mid);
    toRgb(dissolve.page);
  }
  warmBackdrop();
  if (CAST_SPECS[getEffectTier()].shadow) {
    getShadowCanvas();
  }
};

/** Pre-warms cached palettes, the backdrop's scene, and shadow ring when idle. */
export const warmTransitions = () => {
  if (warmed || cancelPendingWarmup) {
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
  // No animation for people who asked for less motion, nor where the browser cannot run one.
  if (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !("startViewTransition" in document)
  ) {
    applySelected();
    return;
  }

  stopRunning =
    next.skin === "dither" ? sendDissolve(next, origin) : castShadow(origin);
};
