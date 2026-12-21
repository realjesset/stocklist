import type { DitherColors } from "../palette";
import { createHorizon, fillDots, hash } from "./shared";
import type { Backdrop, Grid } from "./shared";

/** Dots from one window to the next, each way. A window is two dots square. */
const WINDOW_PITCH = 4;
/** Milliseconds a beacon is on, and then off. */
const BEACON_BEAT = 700;

interface Tower {
  /** The height of the mast on its roof, in dots; 0 for none. */
  mast: number;
  left: number;
  seed: number;
  top: number;
  width: number;
}

/** A row of towers along the horizon. The row behind is taller and has gaps between towers. */
const raise = (grid: Grid, behind: boolean) => {
  const horizon = createHorizon(grid);
  // On an upright screen the page's content is right above: the towers stay half as tall.
  const scale = grid.cols >= grid.rows ? 1 : 0.5;
  const towers: Tower[] = [];
  let left = -3;
  let seed = behind ? 1000 : 0;
  while (left < grid.cols) {
    seed += 1;
    const width = 9 + Math.floor(hash(seed) * 12);
    const lift =
      scale *
      (behind ? 0.12 + hash(seed + 0.5) * 0.2 : 0.03 + hash(seed + 0.5) * 0.15);
    towers.push({
      left,
      mast: hash(seed + 0.25) < 0.3 ? 3 + Math.floor(hash(seed + 0.75) * 5) : 0,
      seed,
      top: Math.round(horizon(left + width / 2) - grid.rows * lift),
      width,
    });
    left += width + (behind ? 2 + Math.floor(hash(seed + 0.1) * 5) : 0);
  }
  return towers;
};

/** A tower's windows. Each goes on and off in its own time, a few of them amber. */
const drawWindows = (
  pixels: Uint32Array,
  grid: Grid,
  palette: DitherColors,
  tower: Tower,
  time: number
) => {
  const right = tower.left + tower.width - WINDOW_PITCH;
  for (let y = tower.top + 3; y < grid.rows - 2; y += WINDOW_PITCH) {
    for (let x = tower.left + 2; x < right; x += WINDOW_PITCH) {
      const seed = tower.seed * 131 + x * 17 + y;
      // How many times this window has changed: every 2.5 to 7.5 seconds.
      const turn = Math.floor(
        time / (2500 + hash(seed) * 5000) + hash(seed + 0.5)
      );
      const roll = hash(seed + turn * 0.37);
      let color = palette.deep;
      if (roll < 0.4) {
        color = palette.bright;
      } else if (roll < 0.47) {
        color = palette.accent;
      }
      fillDots(pixels, grid, x, y, 2, 2, color);
    }
  }
};

/**
 * A financial district at the bottom of the page, its towers taller to the right: a dithered
 * row behind, and a solid row in front with windows that light up and go dark, and amber
 * beacons blinking on the masts.
 */
export const skyline: Backdrop = (grid) => {
  const back = raise(grid, true);
  const front = raise(grid, false);

  return (pixels, palette, time) => {
    for (const { left, top, width } of back) {
      fillDots(pixels, grid, left, top, width, grid.rows, palette.mid, 0.5);
    }
    for (const tower of front) {
      const { left, mast, seed, top, width } = tower;
      fillDots(pixels, grid, left, top, width, grid.rows, palette.mid);
      // The side in shade, which also parts a tower from the next.
      fillDots(pixels, grid, left + width - 2, top, 2, grid.rows, palette.deep);
      if (grid.fine) {
        drawWindows(pixels, grid, palette, tower, time);
      }
      if (mast > 0) {
        const middle = left + Math.floor(width / 2);
        fillDots(pixels, grid, middle, top - mast, 1, mast, palette.mid);
        if (Math.floor(time / BEACON_BEAT + seed) % 2 === 0) {
          fillDots(pixels, grid, middle, top - mast - 1, 1, 1, palette.accent);
        }
      }
    }
  };
};
