import type { Category } from "@/lib/api/queries";
import { getWatchlist } from "@/lib/watchlist/store";

/** The category that the carousel opens on: where the last pick was made, or else the first. */
export const startIn = (categories: readonly Category[]) => {
  const last = getWatchlist().categories.at(-1);
  return (categories.find(({ id }) => id === last) ?? categories[0])?.id;
};
