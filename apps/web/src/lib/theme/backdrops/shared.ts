import { BAYER_LEVELS, bayerAt } from "../dither";
import type { DitherColors } from "../palette";

/** The grid a backdrop draws on: one cell per dither dot. */
export interface Grid {
  cols: number;
  /** Whether to draw the fine details. Off on the lightest device tier. */
  fine: boolean;
  rows: number;
}

/**
 * Draws one frame into `pixels`: one word per dot, row by row, cleared beforehand. `time` is
 * in milliseconds. A frame has to follow from `time` alone: it mostly grows from one frame to
 * the next, but stands still while the backdrop is held and is 0 for people who asked for
 * less motion.
 */
export type Painter = (
  pixels: Uint32Array,
  palette: DitherColors,
  time: number
) => void;

/** Sets a backdrop up for a grid and returns what draws its frames. */
export interface Backdrop {
  (grid: Grid): Painter;
  /**
   * Milliseconds from one drawn frame to the next, for a scene that moves too slowly to need
   * the device tier's pace. Never drawn faster than the tier allows.
   */
  frameInterval?: number;
}

/** A fixed pseudo-random value from 0 to 1 for a number. */
export const hash = (n: number) => {
  const value = Math.sin(n * 127.1 + 311.7) * 43_758.5453;
  return value - Math.floor(value);
};

/** Smooth noise from 0 to 1 along one axis, with a new random value at each whole number. */
export const noise = (x: number) => {
  const cell = Math.floor(x);
  const t = x - cell;
  const from = hash(cell);
  return from + (hash(cell + 1) - from) * t * t * (3 - 2 * t);
};

/** Whether the dot at (x, y) is on when its area is shaded at `density`, from 0 to 1. */
export const dotOn = (x: number, y: number, density: number) =>
  density > (bayerAt(x, y) + 0.5) / BAYER_LEVELS;

/** Fills a rectangle of dots, clipped to the grid, at a dither `density` from 0 to 1. */
export const fillDots = (
  pixels: Uint32Array,
  { cols, rows }: Grid,
  left: number,
  top: number,
  width: number,
  height: number,
  color: number,
  density = 1
) => {
  // No dot is on at a density of nothing.
  if (density <= 0) {
    return;
  }
  const fromX = Math.max(0, Math.round(left));
  const toX = Math.min(cols, Math.round(left + width));
  const fromY = Math.max(0, Math.round(top));
  const toY = Math.min(rows, Math.round(top + height));
  for (let y = fromY; y < toY; y += 1) {
    const row = y * cols;
    for (let x = fromX; x < toX; x += 1) {
      if (density >= 1 || dotOn(x, y, density)) {
        pixels[row + x] = color;
      }
    }
  }
};

/**
 * The row a scene's top edge sits at, column by column: low at the left, under the page's
 * content, and climbing to the right.
 */
export const createHorizon = ({ cols, rows }: Grid) => {
  const wide = cols >= rows;
  const low = rows * (wide ? 0.92 : 0.95);
  const high = rows * (wide ? 0.5 : 0.74);
  return (x: number) =>
    low - (low - high) * Math.max(0, Math.min(1, x / cols)) ** 1.5;
};
