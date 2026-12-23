import type { EffectTier } from "@/lib/effects/forced";

import { reachOf } from "./effect";
import type { Point, ThemeEffect } from "./effect";
import { getEffectTier, subscribeEffectTier } from "./tier";

/*
 * The change of theme: the new one opens in a circle from the switcher, with
 * a shadow ring ahead of its edge. The ring is one small canvas, drawn once and scaled up by
 * the compositor, so that no gradient is repainted per frame. The lightest tier leaves it out.
 */

// Drawn at 2x: 400x400 for a box of 200x200 CSS pixels (`.theme-cast` in styles.css).
const SHADOW_CSS_SIZE = 200;
const SHADOW_HALF = SHADOW_CSS_SIZE / 2;
const SHADOW_CANVAS_SIZE = SHADOW_CSS_SIZE * 2;
/** Where the shadow starts, as a share of the canvas's radius: the edge of the new theme. */
const SHADOW_INNER_RATIO = 0.85;

const CAST_EASING = "cubic-bezier(0.5, 0, 0.2, 1)";

interface CastSpec {
  duration: number;
  shadow: boolean;
}

const CAST_SPECS: Record<EffectTier, CastSpec> = {
  high: { duration: 720, shadow: true },
  low: { duration: 420, shadow: false },
  mid: { duration: 600, shadow: true },
};

let cachedShadow: HTMLCanvasElement | undefined;
/**
 * The cast that has the shadow now. One canvas serves every cast, and a cast that ends late
 * must leave it alone once a newer one has taken it.
 */
let shadowOwner: symbol | undefined;

const getShadow = (): HTMLCanvasElement | undefined => {
  if (cachedShadow) {
    return cachedShadow;
  }
  const canvas = document.createElement("canvas");
  canvas.className = "theme-cast";
  canvas.setAttribute("aria-hidden", "true");
  canvas.width = SHADOW_CANVAS_SIZE;
  canvas.height = SHADOW_CANVAS_SIZE;
  const context = canvas.getContext("2d");
  if (!context) {
    // No drawing context to be had: the circle opens without a shadow.
    return undefined;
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
  cachedShadow = canvas;
  return canvas;
};

// A device that has stepped down to the tier without a shadow gives its canvas back.
subscribeEffectTier(() => {
  if (!CAST_SPECS[getEffectTier()].shadow && cachedShadow) {
    cachedShadow.remove();
    cachedShadow.width = 0;
    cachedShadow.height = 0;
    cachedShadow = undefined;
  }
});

/** Draws the shadow ring ahead of the first tap, on the tiers that have one. */
export const warmCast = () => {
  if (CAST_SPECS[getEffectTier()].shadow) {
    getShadow();
  }
};

/** Prepares a cast that opens from `origin`. */
export const createCast = (origin: Point): ThemeEffect => {
  const spec = CAST_SPECS[getEffectTier()];
  const shadow = spec.shadow ? getShadow() : undefined;
  const owner = Symbol("cast");
  shadowOwner = owner;

  return {
    duration: spec.duration,
    overlay: shadow,
    play: (startedAt, offset) => {
      const root = document.documentElement;
      // The circle is cut out of the page's picture, where the origin lies `offset` further
      // in, and has that much further to go to its farthest corner.
      const radius = reachOf(origin) + Math.hypot(offset.x, offset.y);
      const at = `at ${origin.x + offset.x}px ${origin.y + offset.y}px`;
      const timing: KeyframeAnimationOptions = {
        duration: spec.duration,
        easing: CAST_EASING,
        fill: "both",
      };
      const animations = [
        root.animate(
          { clipPath: [`circle(0px ${at})`, `circle(${radius}px ${at})`] },
          { ...timing, pseudoElement: "::view-transition-new(root)" }
        ),
      ];
      if (shadow) {
        // The shadow's own picture lies where its canvas does, at the page's top left corner,
        // so it is moved by the origin as measured on the page. The inner edge of the ring
        // stays on the edge of the circle.
        const move = `translate(${origin.x - SHADOW_HALF}px, ${origin.y - SHADOW_HALF}px)`;
        const scale = radius / (SHADOW_HALF * SHADOW_INNER_RATIO);
        animations.push(
          root.animate(
            { transform: [`${move} scale(0)`, `${move} scale(${scale})`] },
            { ...timing, pseudoElement: "::view-transition-new(theme-cast)" }
          )
        );
      }
      // One time zero for the circle and the ring: a frame of drift would show at the edge.
      for (const animation of animations) {
        animation.startTime = startedAt;
      }
      return animations;
    },
    stop: () => {
      if (shadow && shadowOwner === owner) {
        shadow.remove();
        shadowOwner = undefined;
      }
    },
  };
};
