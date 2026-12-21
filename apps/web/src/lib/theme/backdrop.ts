import { BACKDROPS, getBackdrop, subscribeBackdrop } from "./backdrops/choice";
import type { Painter, Palette } from "./backdrops/shared";
import { packRgb, readTokens, toRgb } from "./dither";
import { getEffectTier, subscribeEffectTier } from "./tier";
import type { EffectTier } from "./tier";

/*
 * The dither skin's page background: an animated scene (backdrops/ has them) on a canvas
 * under the page, drawn a few CSS pixels per dot in the skin's `--dither-*` colours.
 */

export const BACKDROP_TOKEN_NAMES = [
  "--dither-deep",
  "--dither-mid",
  "--dither-bright",
  "--dither-rim",
  "--dither-dust",
] as const;

interface TierConfig {
  /** The longer side of the viewport is at most this many dots. */
  dotDivisor: number;
  /** Whether scenes draw their fine details. */
  fine: boolean;
  /** Milliseconds from one drawn frame to the next. */
  frameInterval: number;
  /** The smallest a dot gets, in CSS pixels. */
  minDot: number;
}

const TIER_CONFIG: Record<EffectTier, TierConfig> = {
  high: { dotDivisor: 400, fine: true, frameInterval: 1000 / 15, minDot: 4 },
  low: { dotDivisor: 260, fine: false, frameInterval: 1000 / 8, minDot: 6 },
  mid: { dotDivisor: 320, fine: true, frameInterval: 1000 / 12, minDot: 5 },
};

interface Scene {
  cols: number;
  image: ImageData;
  key: string;
  paint: Painter;
  /** The image's dots as one word each, row by row. */
  pixels: Uint32Array;
  rows: number;
}

let cachedScene: Scene | undefined;

const getScene = (width: number, height: number, config: TierConfig): Scene => {
  const dot = Math.max(
    config.minDot,
    Math.ceil(Math.max(width, height) / config.dotDivisor)
  );
  const cols = Math.ceil(width / dot);
  const rows = Math.ceil(height / dot);
  const id = getBackdrop();
  const key = `${id}:${cols}x${rows}:${config.fine}`;
  if (cachedScene?.key === key) {
    return cachedScene;
  }
  const image = new ImageData(cols, rows);
  cachedScene = {
    cols,
    image,
    key,
    paint: BACKDROPS[id]({ cols, fine: config.fine, rows }),
    pixels: new Uint32Array(image.data.buffer),
    rows,
  };
  return cachedScene;
};

const packPalette = (tokens: readonly string[]): Palette => {
  const [deep = "", mid = "", bright = "", rim = "", dust = ""] = tokens;
  return {
    bright: packRgb(toRgb(bright)),
    deep: packRgb(toRgb(deep)),
    dust: packRgb(toRgb(dust)),
    mid: packRgb(toRgb(mid)),
    rim: packRgb(toRgb(rim)),
  };
};

// Cached per mode ("light" / "dark") so switching modes never forces a synchronous style flush.
const paletteCache = new Map<string, Palette>();

const readPalette = (): Palette => {
  const mode = document.documentElement.classList.contains("dark")
    ? "dark"
    : "light";
  const cached = paletteCache.get(mode);
  if (cached) {
    return cached;
  }
  const palette = packPalette(
    readTokens(document.documentElement, BACKDROP_TOKEN_NAMES)
  );
  paletteCache.set(mode, palette);
  return palette;
};

/** Caches a mode's backdrop palette from tokens already read during idle warmup. */
export const primeBackdropPalette = (
  mode: "dark" | "light",
  tokens: readonly string[]
) => {
  if (!paletteCache.has(mode)) {
    paletteCache.set(mode, packPalette(tokens));
  }
};

/** Sets the scene up during idle time so the first switch into dither never stalls on it. */
export const warmBackdrop = () => {
  getScene(window.innerWidth, window.innerHeight, TIER_CONFIG[getEffectTier()]);
};

// A theme change on the lightest tier pauses the backdrop, so that the two do not compete for
// frames. Each caller holds its own token; overlapping changes keep it paused until all end.
const pauseTokens = new Set<symbol>();
const pauseListeners = new Set<() => void>();

/** Stops the backdrop moving. Call the returned function to let it move again. */
export const pauseBackdrop = () => {
  const token = Symbol("backdrop-pause");
  const wasPaused = pauseTokens.size > 0;
  pauseTokens.add(token);
  if (!wasPaused) {
    for (const listener of pauseListeners) {
      listener();
    }
  }
  let released = false;
  return () => {
    if (released) {
      return;
    }
    released = true;
    pauseTokens.delete(token);
    if (pauseTokens.size === 0) {
      for (const listener of pauseListeners) {
        listener();
      }
    }
  };
};

/**
 * Draws the backdrop on the canvas until the returned function is called. Its colours are the
 * document's `--dither-*` tokens, read again whenever the theme on <html> changes.
 */
export const startBackdrop = (canvas: HTMLCanvasElement) => {
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("2D canvas is unavailable");
  }
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let config = TIER_CONFIG[getEffectTier()];
  let palette = readPalette();
  let scene: Scene | undefined;
  let frameId = 0;
  let paintedAt = -config.frameInterval;
  let lastTime = 0;

  const render = (time: number) => {
    scene ??= getScene(window.innerWidth, window.innerHeight, config);
    if (canvas.width !== scene.cols || canvas.height !== scene.rows) {
      canvas.width = scene.cols;
      canvas.height = scene.rows;
    }
    scene.pixels.fill(0);
    scene.paint(scene.pixels, palette, time);
    context.putImageData(scene.image, 0, 0);
    lastTime = time;
  };

  const stopLoop = () => {
    if (frameId !== 0) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
  };

  const frame = (time: number) => {
    if (pauseTokens.size > 0) {
      frameId = 0;
      return;
    }
    if (time - paintedAt >= config.frameInterval) {
      paintedAt = time;
      render(time);
    }
    frameId = requestAnimationFrame(frame);
  };

  const startLoop = () => {
    if (still || pauseTokens.size > 0 || frameId !== 0) {
      return;
    }
    frameId = requestAnimationFrame(frame);
  };

  /** Shows a change in what it draws from (colours, scene, size) on the next frame. */
  const refresh = () => {
    if (still) {
      render(0);
    } else if (pauseTokens.size > 0) {
      // One frame, at the moment it stopped at, without setting it moving again.
      stopLoop();
      frameId = requestAnimationFrame((time) => {
        frameId = 0;
        render(lastTime || time);
      });
    } else {
      // The running loop draws on its next frame instead of waiting out its interval.
      paintedAt = -config.frameInterval;
    }
  };

  const onPauseChange = () => {
    if (pauseTokens.size > 0) {
      stopLoop();
    } else {
      // Wait one full interval after the theme change is cleared away before moving again,
      // so that the first frame drawn never lands on the one that clears it.
      paintedAt = performance.now();
      startLoop();
    }
  };

  const rebuild = () => {
    config = TIER_CONFIG[getEffectTier()];
    scene = undefined;
    refresh();
  };

  const themeWatch = new MutationObserver(() => {
    // Switching away from dither triggers this microtask before React unmounts the backdrop;
    // bail out so we never force a synchronous style read for a canvas that is hiding.
    if (document.documentElement.dataset.skin !== "dither") {
      return;
    }
    palette = readPalette();
    refresh();
  });
  themeWatch.observe(document.documentElement, {
    attributeFilter: ["class", "data-skin"],
  });

  pauseListeners.add(onPauseChange);
  const stopTierWatch = subscribeEffectTier(rebuild);
  const stopChoiceWatch = subscribeBackdrop(rebuild);
  window.addEventListener("resize", rebuild);

  if (still || pauseTokens.size > 0) {
    refresh();
  } else {
    startLoop();
  }

  return () => {
    stopLoop();
    pauseListeners.delete(onPauseChange);
    stopTierWatch();
    stopChoiceWatch();
    themeWatch.disconnect();
    window.removeEventListener("resize", rebuild);
    // Release the backing store while the classic skin is active.
    canvas.width = 0;
    canvas.height = 0;
  };
};
