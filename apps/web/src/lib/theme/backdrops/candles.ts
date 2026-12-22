import { createHorizon, fillDots, hash, noise } from "./shared";
import type { Backdrop } from "./shared";

/** Dots from one candle to the next, and the width of a candle's body. */
const PITCH = 8;
const BODY = 5;
/** Candles that go by per millisecond: a new one every 2.4 seconds. */
const SPEED = 1 / 2400;
/** Dotted guide lines across the plot, as shares of the page's height from the bottom. */
const GUIDES = [0.14, 0.26, 0.38, 0.5];

/**
 * A candlestick chart that climbs to the right and runs slowly to the left. Green candles
 * closed higher than they opened, amber ones lower; their volume stands along the bottom.
 */
export const candles: Backdrop = (grid) => {
  const { cols, fine, rows } = grid;
  const horizon = createHorizon(grid);
  /** How far a price strays above or below the middle of the chart, in dots. */
  const swing = rows * 0.08;
  /** The chart is lifted clear of the volume bars under it. */
  const lift = rows * 0.07;
  const count = Math.ceil(cols / PITCH) + 1;

  /** The closing price of a candle, in dots above the middle of the chart. */
  const closeOf = (index: number) =>
    (noise(index * 0.19) * 0.65 + noise(index * 0.83 + 40) * 0.35 - 0.5) *
    2 *
    swing;

  return (pixels, palette, time) => {
    if (fine) {
      for (const share of GUIDES) {
        const y = Math.round(rows * (1 - share));
        for (let x = 0; x < cols; x += 4) {
          // Only under the chart, so that the lines stay off the page's content.
          if (y > horizon(x) - lift - swing) {
            pixels[y * cols + x] = palette.line;
          }
        }
      }
    }

    const scroll = time * SPEED;
    const first = Math.floor(scroll);
    const shift = Math.round((scroll - first) * PITCH);
    for (let place = 0; place < count; place += 1) {
      const index = first + place;
      const left = place * PITCH - shift;
      const middle = horizon(left + BODY / 2) - lift;
      const open = closeOf(index - 1);
      const close = closeOf(index);
      const rose = close >= open;
      const color = rose ? palette.mid : palette.accent;
      const top = Math.round(middle - Math.max(open, close));
      const height = Math.max(1, Math.round(Math.abs(close - open)));

      const volume = 2 + Math.round(hash(index * 3) * rows * 0.05);
      fillDots(pixels, grid, left, rows - volume, BODY, volume, color, 0.5);

      // The wick: the highest and lowest prices, a few dots past the body either way.
      const high = top - 1 - Math.floor(hash(index * 3 + 1) * 4);
      const low = top + height + 1 + Math.floor(hash(index * 3 + 2) * 4);
      fillDots(pixels, grid, left + 2, high, 1, low - high, color);
      fillDots(pixels, grid, left, top, BODY, height, color);
      if (rose) {
        fillDots(pixels, grid, left + 1, top, 1, height, palette.bright);
      }
    }
  };
};
