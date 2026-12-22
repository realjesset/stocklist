import { BAYER_LEVELS, bayerAt } from "./dither";
import { reachOf, viewportSize } from "./effect";
import type { Point, ThemeEffect } from "./effect";
import type { DitherColors } from "./palette";
import { getEffectTier } from "./tier";
import type { EffectTier } from "./tier";

/*
 * The change into the dither skin: a wave of fine dither dots runs out from the switcher and
 * the new theme is left behind it. It scales to the device tier (`tier.ts`): the full wave on
 * high, coarser dots and a shorter run on mid and low.
 */

/** The colours of the theme coming in that the wave is drawn in. */
export type DissolveColors = Pick<DitherColors, "ink" | "mid" | "page">;

interface DissolveOptions {
  colors: DissolveColors;
  /** The middle of the switcher, where the wave starts from. */
  origin: Point;
}

/**
 * A canvas over the whole page with one pixel per dither dot, scaled up without smoothing.
 * Nothing where the browser has no drawing context to give.
 */
const createFxCanvas = (dot: number, width: number, height: number) => {
  const canvas = document.createElement("canvas");
  canvas.className = "theme-fx-canvas";
  canvas.setAttribute("aria-hidden", "true");
  // At least one dot each way: an image cannot be empty, and a window can be sized to nothing.
  canvas.width = Math.max(1, Math.ceil(width / dot));
  canvas.height = Math.max(1, Math.ceil(height / dot));
  const context = canvas.getContext("2d");
  return context ? { canvas, context } : undefined;
};

/** Calls `draw` every frame with the time since the start, until it returns false. */
const createLoop = (draw: (elapsed: number) => boolean) => {
  let frameId = 0;
  return {
    start: (startedAt: number) => {
      const frame = (now: number) => {
        frameId = draw(now - startedAt) ? requestAnimationFrame(frame) : 0;
      };
      frameId = requestAnimationFrame(frame);
    },
    stop: () => {
      cancelAnimationFrame(frameId);
      frameId = 0;
    },
  };
};

interface DissolveSpec {
  desktopBand: number;
  dot: number;
  duration: number;
  phoneBand: number;
}

const DISSOLVE_SPECS: Record<EffectTier, DissolveSpec> = {
  high: { desktopBand: 128, dot: 4, duration: 900, phoneBand: 88 },
  low: { desktopBand: 92, dot: 8, duration: 560, phoneBand: 64 },
  mid: { desktopBand: 112, dot: 6, duration: 740, phoneBand: 76 },
};

/**
 * How fast the dots thicken towards the middle of the wave. Above the number of dither
 * levels the middle is solid: here for the inner 40% of the wave's width on either side.
 */
const DISSOLVE_GAIN = 27;
/** How far the wave's edge wanders from a true circle, in CSS pixels. */
const DISSOLVE_SWAY = 14;

/**
 * A ring of dither dots that widens from the origin: sparse at both edges, solid in the
 * middle. The new theme opens in a circle that stays under the solid part, so the old page
 * seems to dissolve into dots and the new one to come out of them.
 *
 * Each frame walks only the rows and spans that the ring crosses, and uploads only the box
 * around the dots it drew or cleared.
 *
 * Returns nothing where the browser has no canvas to draw it on.
 */
export const createDissolve = ({
  colors,
  origin,
}: DissolveOptions): ThemeEffect | undefined => {
  const spec = DISSOLVE_SPECS[getEffectTier()];
  const { dot } = spec;
  const { height, width } = viewportSize();
  const fx = createFxCanvas(dot, width, height);
  if (!fx) {
    return undefined;
  }
  const { canvas, context } = fx;
  const cols = canvas.width;
  const rows = canvas.height;
  /** Half the width of the wave. */
  const band = width < 640 ? spec.phoneBand : spec.desktopBand;
  const invBand = 1 / band;
  const reach = reachOf(origin);
  // The middle of the wave starts one half-width inside the origin and ends one past the
  // farthest corner, so that the whole wave enters and leaves the screen.
  const travel = reach + band * 2;

  // Dots that come on first are dark, the next ones green, and the rest fill in the page.
  const colorByLevel = Uint32Array.from(
    { length: BAYER_LEVELS },
    (_, level) => {
      if (level < 1) {
        return colors.ink;
      }
      return level < 4 ? colors.mid : colors.page;
    }
  );

  const image = context.createImageData(cols, rows);
  const pixels = new Uint32Array(image.data.buffer);

  // Two slow waves, one across and one down, pull the edge off a perfect circle.
  const phase = Math.random() * Math.PI * 2;
  const swayScale = (dot / 4) * 0.09;
  const swayScaleY = (dot / 4) * 0.07;
  const swayAcross = Float32Array.from(
    { length: cols },
    (_, x) => Math.sin(x * swayScale + phase) * DISSOLVE_SWAY * 0.5
  );
  const swayDown = Float32Array.from(
    { length: rows },
    (_, y) => Math.cos(y * swayScaleY + phase) * DISSOLVE_SWAY * 0.5
  );

  const originX = origin.x;
  const originY = origin.y;
  const invDot = 1 / dot;
  // The boxes around the dots of the frame before and of this one, in canvas pixels. A box
  // with its minimum past its maximum is empty.
  let prevMinX = cols;
  let prevMinY = rows;
  let prevMaxX = 0;
  let prevMaxY = 0;
  let curMinX = cols;
  let curMinY = rows;
  let curMaxX = 0;
  let curMaxY = 0;

  /** Draws one row's dots from `startX` up to `endX` and widens this frame's box to them. */
  const paintSpan = (
    y: number,
    rowOffset: number,
    dySq: number,
    swayY: number,
    middle: number,
    startX: number,
    endX: number
  ) => {
    let minWritten = endX;
    let maxWritten = startX;
    for (let x = startX; x < endX; x += 1) {
      const dx = (x + 0.5) * dot - originX;
      const distance = Math.sqrt(dx * dx + dySq) + (swayAcross[x] ?? 0) + swayY;
      const off = Math.abs(distance - middle);
      if (off < band) {
        const order = bayerAt(x, y);
        if (order < (1 - off * invBand) * DISSOLVE_GAIN) {
          pixels[rowOffset + x] = colorByLevel[order] ?? colors.page;
          minWritten = Math.min(minWritten, x);
          maxWritten = Math.max(maxWritten, x + 1);
        }
      }
    }
    if (maxWritten > minWritten) {
      curMinX = Math.min(curMinX, minWritten);
      curMaxX = Math.max(curMaxX, maxWritten);
      curMinY = Math.min(curMinY, y);
      curMaxY = Math.max(curMaxY, y + 1);
    }
  };

  const loop = createLoop((elapsed) => {
    const progress = Math.max(0, Math.min(1, elapsed / spec.duration));
    const middle = progress * travel - band;

    if (prevMaxY > prevMinY) {
      pixels.fill(0, prevMinY * cols, prevMaxY * cols);
    }
    curMinX = cols;
    curMinY = rows;
    curMaxX = 0;
    curMaxY = 0;

    // Conservative outer and inner circle bounds accounting for maximum sway perturbation.
    const rOut = middle + band + DISSOLVE_SWAY;
    const rIn = Math.max(0, middle - band - DISSOLVE_SWAY);

    if (rOut > 0) {
      const rOutSq = rOut * rOut;
      const rInSq = rIn * rIn;
      const minY = Math.max(0, Math.floor((originY - rOut) * invDot));
      const maxY = Math.min(rows, Math.ceil((originY + rOut) * invDot));

      for (let y = minY; y < maxY; y += 1) {
        const dy = (y + 0.5) * dot - originY;
        const dySq = dy * dy;
        if (dySq > rOutSq) {
          continue;
        }
        const xOuter = Math.sqrt(rOutSq - dySq);
        const leftOut = Math.max(0, Math.floor((originX - xOuter) * invDot));
        const rightOut = Math.min(cols, Math.ceil((originX + xOuter) * invDot));
        if (leftOut >= rightOut) {
          continue;
        }

        const rowOffset = y * cols;
        const swayY = swayDown[y] ?? 0;

        if (rIn > 0 && dySq < rInSq) {
          const xInner = Math.sqrt(rInSq - dySq);
          const leftIn = Math.min(
            rightOut,
            Math.max(leftOut, Math.ceil((originX - xInner) * invDot))
          );
          const rightIn = Math.max(
            leftOut,
            Math.min(rightOut, Math.floor((originX + xInner) * invDot))
          );
          if (leftOut < leftIn) {
            paintSpan(y, rowOffset, dySq, swayY, middle, leftOut, leftIn);
          }
          if (rightIn < rightOut) {
            paintSpan(y, rowOffset, dySq, swayY, middle, rightIn, rightOut);
          }
        } else {
          paintSpan(y, rowOffset, dySq, swayY, middle, leftOut, rightOut);
        }
      }
    }

    const dirtyX = Math.min(prevMinX, curMinX);
    const dirtyY = Math.min(prevMinY, curMinY);
    const dirtyRight = Math.max(prevMaxX, curMaxX);
    const dirtyBottom = Math.max(prevMaxY, curMaxY);
    if (dirtyRight > dirtyX && dirtyBottom > dirtyY) {
      context.putImageData(
        image,
        0,
        0,
        dirtyX,
        dirtyY,
        dirtyRight - dirtyX,
        dirtyBottom - dirtyY
      );
    }

    prevMinX = curMinX;
    prevMinY = curMinY;
    prevMaxX = curMaxX;
    prevMaxY = curMaxY;

    return progress < 1;
  });

  return {
    duration: spec.duration,
    overlay: canvas,
    play: (startedAt, offset) => {
      loop.start(startedAt);
      // The circle is cut out of the page's picture, where the origin lies `offset` further
      // in. The dots are on a canvas of their own, which the browser lays where it belongs.
      const at = `at ${origin.x + offset.x}px ${origin.y + offset.y}px`;
      // The circle's edge is the middle of the wave: closed until the middle is on screen.
      const reveal = document.documentElement.animate(
        [
          { clipPath: `circle(0px ${at})`, offset: 0 },
          { clipPath: `circle(0px ${at})`, offset: band / travel },
          { clipPath: `circle(${reach + band}px ${at})`, offset: 1 },
        ],
        {
          duration: spec.duration,
          fill: "both",
          pseudoElement: "::view-transition-new(root)",
        }
      );
      // The same time zero as the dots, so that neither runs a frame ahead.
      reveal.startTime = startedAt;
      return [reveal];
    },
    stop: () => {
      loop.stop();
      canvas.remove();
      canvas.width = 0;
      canvas.height = 0;
    },
  };
};
