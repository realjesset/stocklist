import type { WebGLRenderer } from "three";

import type { EffectTier } from "@/lib/effects/forced";
import { TUNING } from "@/lib/effects/tuning";

/* What the GPU can do, asked before anything shows. */

/** WebGL that runs on the processor. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|basic render/iu;

export const isSoftware = (renderer: WebGLRenderer) => {
  const gl = renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return SOFTWARE.test(
    String(gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER))
  );
};

/** How long a draw takes, in milliseconds, with the GPU's part of it. */
export const timeDraw = (renderer: WebGLRenderer, draw: () => void) => {
  const gl = renderer.getContext();
  const pixel = new Uint8Array(4);
  return () => {
    const began = performance.now();
    draw();
    // Has to wait until it is drawn.
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    return performance.now() - began;
  };
};

/**
 * Draws a few times, and tells the tier from the quickest: a phone's GPU starts slowly.
 * `costOfDraw` draws once and returns how long that took, in milliseconds.
 */
export const audition = (costOfDraw: () => number): EffectTier => {
  const { bailMs, highMs, midMs, take, warm } = TUNING.audition;
  // The warm ones say nothing about the device, however long they take.
  for (let round = 0; round < warm; round += 1) {
    costOfDraw();
  }
  let best = Infinity;
  let slow = 0;
  // One slow draw can be a hiccup. Two in a row are the device.
  for (let round = 0; round < take && slow < 2; round += 1) {
    const cost = costOfDraw();
    best = Math.min(best, cost);
    slow = cost > bailMs ? slow + 1 : 0;
  }
  if (best <= highMs) {
    return "high";
  }
  return best <= midMs ? "mid" : "low";
};
