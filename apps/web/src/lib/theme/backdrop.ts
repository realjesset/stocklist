import { backdrop } from "./backdrops/choice";
import type { Painter } from "./backdrops/shared";
import { viewportSize } from "./effect";
import { ditherColors } from "./palette";
import { getThemeState, subscribeTheme } from "./store";
import { getEffectTier, subscribeEffectTier } from "./tier";
import type { EffectTier } from "./tier";

/*
 * The dither skin's page background: an animated scene (backdrops/choice.ts names it) on a
 * canvas under the page, drawn a few CSS pixels per dot in the skin's colours (palette.ts).
 */

interface TierConfig {
  /** The longer side of the viewport is at most this many dots. */
  dotDivisor: number;
  /** Whether scenes draw their fine details. */
  fine: boolean;
  /** Milliseconds from one drawn frame to the next, unless the scene asks for longer. */
  frameInterval: number;
  /** The smallest a dot gets, in CSS pixels. */
  minDot: number;
}

const TIER_CONFIG: Record<EffectTier, TierConfig> = {
  high: { dotDivisor: 400, fine: true, frameInterval: 1000 / 15, minDot: 4 },
  low: { dotDivisor: 260, fine: false, frameInterval: 1000 / 8, minDot: 6 },
  mid: { dotDivisor: 320, fine: true, frameInterval: 1000 / 12, minDot: 5 },
};

/**
 * A frame is drawn up to this much early. The display's frames come at its own pace, four
 * or five of them to an interval above on a 60 Hz one, and without the slack one that
 * arrives a hair early would wait for the next.
 */
const FRAME_SLACK_MS = 4;

interface Scene {
  cols: number;
  image: ImageData;
  paint: Painter;
  /** The image's dots as one word each, row by row. */
  pixels: Uint32Array;
  rows: number;
}

const createScene = (config: TierConfig): Scene => {
  const { height, width } = viewportSize();
  const dot = Math.max(
    config.minDot,
    Math.ceil(Math.max(width, height) / config.dotDivisor)
  );
  // At least one dot each way: an image cannot be empty, and a window can be sized to nothing.
  const cols = Math.max(1, Math.ceil(width / dot));
  const rows = Math.max(1, Math.ceil(height / dot));
  const image = new ImageData(cols, rows);
  return {
    cols,
    image,
    paint: backdrop({ cols, fine: config.fine, rows }),
    pixels: new Uint32Array(image.data.buffer),
    rows,
  };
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
 * Draws the backdrop on the canvas, in the dither colours of the mode the page is in, until
 * the returned function is called.
 */
export const startBackdrop = (canvas: HTMLCanvasElement) => {
  const context = canvas.getContext("2d");
  let { mode } = getThemeState().applied;
  const colors = ditherColors(mode);
  if (!context || !colors) {
    return () => {
      // The browser had no canvas to draw on, so the page goes without its backdrop and
      // there is nothing to stop.
    };
  }
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let config = TIER_CONFIG[getEffectTier()];
  let palette = colors;
  let scene: Scene | undefined;
  /** The next frame of the running loop, and of a single redraw while it stands still. */
  let loopId = 0;
  let redrawId = 0;
  let paintedAt = -Infinity;
  let lastTime = 0;

  const render = (time: number) => {
    scene ??= createScene(config);
    if (canvas.width !== scene.cols || canvas.height !== scene.rows) {
      canvas.width = scene.cols;
      canvas.height = scene.rows;
    }
    scene.pixels.fill(0);
    scene.paint(scene.pixels, palette, time);
    context.putImageData(scene.image, 0, 0);
    lastTime = time;
  };

  const frame = (time: number) => {
    const interval = Math.max(
      config.frameInterval,
      backdrop.frameInterval ?? 0
    );
    if (time - paintedAt >= interval - FRAME_SLACK_MS) {
      paintedAt = time;
      render(time);
    }
    loopId = requestAnimationFrame(frame);
  };

  /** It stands still for people who asked for less motion, and while it is paused. */
  const isHeld = () => reducedMotion.matches || pauseTokens.size > 0;

  /** Sets it moving or stops it, whichever `isHeld` says. */
  const syncLoop = () => {
    if (isHeld()) {
      cancelAnimationFrame(loopId);
      loopId = 0;
    } else if (loopId === 0) {
      loopId = requestAnimationFrame(frame);
    }
  };

  /** Shows a change in what it draws from (colours, scene, size) on the next frame. */
  const redraw = () => {
    if (!isHeld()) {
      // The running loop draws on its next frame instead of waiting out its interval.
      paintedAt = -Infinity;
    } else if (redrawId === 0) {
      redrawId = requestAnimationFrame((time) => {
        redrawId = 0;
        // Paused, it shows the moment it stopped at; with less motion, always the same one.
        render(reducedMotion.matches ? 0 : lastTime || time);
      });
    }
  };

  const onPauseChange = () => {
    if (pauseTokens.size === 0) {
      // Wait one full interval after the theme change is cleared away before moving again,
      // so that the first frame drawn never lands on the one that clears it.
      paintedAt = performance.now();
    }
    syncLoop();
  };

  const onMotionChange = () => {
    syncLoop();
    redraw();
  };

  const rebuild = () => {
    config = TIER_CONFIG[getEffectTier()];
    scene = undefined;
    redraw();
  };

  const onResize = () => {
    scene = undefined;
    // While it moves, the loop rebuilds the scene at its own pace: once per drawn frame, not
    // once per resize event.
    if (isHeld()) {
      redraw();
    }
  };

  const onThemeChange = () => {
    const { applied } = getThemeState();
    // Leaving the dither skin takes the backdrop down: there is nothing to draw for it.
    if (applied.skin !== "dither" || applied.mode === mode) {
      return;
    }
    ({ mode } = applied);
    palette = ditherColors(mode) ?? palette;
    redraw();
  };

  pauseListeners.add(onPauseChange);
  const stopThemeWatch = subscribeTheme(onThemeChange);
  const stopTierWatch = subscribeEffectTier(rebuild);
  window.addEventListener("resize", onResize);
  reducedMotion.addEventListener("change", onMotionChange);

  syncLoop();
  redraw();

  return () => {
    cancelAnimationFrame(loopId);
    cancelAnimationFrame(redrawId);
    pauseListeners.delete(onPauseChange);
    stopThemeWatch();
    stopTierWatch();
    window.removeEventListener("resize", onResize);
    reducedMotion.removeEventListener("change", onMotionChange);
    // Release the backing store while the classic skin is active.
    canvas.width = 0;
    canvas.height = 0;
  };
};
