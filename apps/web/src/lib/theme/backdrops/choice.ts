import { candles } from "./candles";
import { chart } from "./chart";
import { heatmap } from "./heatmap";
import type { Backdrop } from "./shared";
import { skyline } from "./skyline";
import { tape } from "./tape";

/*
 * The backdrops made for the dither skin. One shows; the others were tried beside it and are
 * kept, ready to be shown instead by naming them below.
 */
const BACKDROPS = {
  candles,
  chart,
  heatmap,
  skyline,
  tape,
} satisfies Record<string, Backdrop>;

/** The backdrop the dither skin shows. */
export const backdrop: Backdrop = BACKDROPS.heatmap;
