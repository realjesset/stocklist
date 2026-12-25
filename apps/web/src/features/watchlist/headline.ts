import type { Move } from "@/lib/stocks/figures";

const HEADLINES: Record<Move["dir"], string> = {
  down: "Your watchlist is down",
  flat: "Your watchlist is flat",
  up: "Your watchlist is up",
};

/** What the page says first, on a window of any size. */
export const headlineOf = (overall: Move | undefined) =>
  overall ? HEADLINES[overall.dir] : "Your watchlist";
