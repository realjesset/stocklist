import { useMediaQuery } from "@/lib/use-media-query";

/**
 * A window with room for one stock beside the list. The same as Tailwind's `lg`. Below it, a
 * stock opens in a drawer, and the way between pages floats at the bottom.
 */
const WIDE = "(min-width: 64rem)";

export const useWide = () => useMediaQuery(WIDE);

/** For handlers, which only have to know at that moment. */
export const isWide = () => window.matchMedia(WIDE).matches;
