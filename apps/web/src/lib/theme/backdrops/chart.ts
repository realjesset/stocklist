import { BAYER_LEVELS, bayerAt } from "../dither";
import { createHorizon, noise } from "./shared";
import type { Backdrop } from "./shared";

/** Noise cells per dot along the line: how drawn out its hills are. */
const STRETCH = 0.028;
/** How fast the line runs to the left, in noise cells per millisecond. */
const SPEED = 0.00035;
/** The line's thickness, in dots. */
const LINE = 2;

/**
 * A price line that climbs to the right and runs slowly to the left, with the area under it
 * shaded: thick with dots at the line, thinning to nothing at the bottom of the page. A
 * dotted line carries the last price across the page.
 */
export const chart: Backdrop = (grid) => {
  const { cols, fine, rows } = grid;
  const horizon = createHorizon(grid);
  /** How far the price strays above or below the middle of the chart, in dots. */
  const swing = rows * 0.07;

  /** The row the line is on at a column. */
  const lineAt = (x: number, drift: number) => {
    const at = x * STRETCH + drift;
    const price =
      noise(at) * 0.6 +
      noise(at * 2.9 + 17) * 0.28 +
      (fine ? noise(at * 7.3 + 5) * 0.12 : 0.06);
    return Math.round(horizon(x) - (price - 0.5) * 2 * swing);
  };

  return (pixels, palette, time) => {
    const drift = time * SPEED;

    const last = lineAt(cols - 1, drift) * cols;
    for (let x = 0; x < cols; x += 4) {
      pixels[last + x] = palette.line;
    }

    for (let x = 0; x < cols; x += 1) {
      const line = lineAt(x, drift);
      const depth = rows - line;
      for (let y = Math.max(0, line); y < rows; y += 1) {
        const below = y - line;
        let color = 0;
        if (below < LINE) {
          color = palette.accent;
        } else {
          // From 1.7 at the line, where most dots are lime, down to 0 at the bottom.
          const shade = (1 - below / depth) ** 1.4 * 1.7;
          const threshold = (bayerAt(x, y) + 0.5) / BAYER_LEVELS;
          if (shade - 1 > threshold) {
            color = palette.bright;
          } else if (shade > threshold) {
            color = palette.mid;
          }
        }
        // The last-price line shows through wherever the shading leaves a dot off.
        if (color !== 0) {
          pixels[y * cols + x] = color;
        }
      }
    }
  };
};
