import type { Category } from "@/lib/api/queries";
import { getWatchlist } from "@/lib/watchlist/store";

import { guestId } from "./guest";

/**
 * The category that the carousel opens on: what came along from the page before, or where the
 * last pick was made, or else the first.
 */
export const startIn = (categories: readonly Category[]) => {
  const find = (wanted: string | undefined) =>
    categories.find(({ id }) => id === wanted);
  const start =
    find(guestId()) ?? find(getWatchlist().categories.at(-1)) ?? categories[0];
  return start?.id;
};
