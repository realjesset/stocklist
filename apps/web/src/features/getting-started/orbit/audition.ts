import type { WebGLRenderer } from "three";

import { TUNING } from "@/lib/effects/tuning";
import type { EffectTier } from "@/lib/theme/tier";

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

/** Draws a few times, and tells the tier from the quickest: a phone's GPU starts slowly. */
export const audition = (
  renderer: WebGLRenderer,
  draw: () => void
): EffectTier => {
  const { bailMs, highMs, midMs, take, warm } = TUNING.audition;
  const gl = renderer.getContext();
  const pixel = new Uint8Array(4);
  let best = Infinity;
  let slow = 0;
  for (let round = 0; round < warm + take; round += 1) {
    const began = performance.now();
    draw();
    // Has to wait until it is drawn.
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    const cost = performance.now() - began;
    slow = cost > bailMs ? slow + 1 : 0;
    if (round >= warm || slow > 1) {
      best = Math.min(best, cost);
    }
    // One can be a hiccup. Two in a row are the device.
    if (slow > 1) {
      break;
    }
  }
  if (best <= highMs) {
    return "high";
  }
  return best <= midMs ? "mid" : "low";
};
