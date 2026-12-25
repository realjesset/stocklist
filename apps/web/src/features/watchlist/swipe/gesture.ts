/* What a finger on a card means. Lengths are in pixels, speeds in pixels per ms, to the left. */

/** How far to the left an open card rests. The button behind it has this much room. */
export const OPEN = 88;
/** Less than this either way, it is still a tap. */
export const SLOP = 10;
/** Sideways has to be this many times as far as up or down. */
const SIDEWAYS = 1.5;
/** From this close to a side of the screen, a swipe is the browser's own: back or forward. */
const EDGE = 24;
/** This fast, a flick opens or closes. */
const FLICK = 0.3;
/** But opens only from this far on. */
const FLICK_FROM = 16;
/** This fast, and past this share of the row, it is thrown out. */
const THROW = 1.2;
const THROW_FROM = 0.35;
/** Let go past this share of the row, and at least this far, the card goes. */
const LONG = 0.5;
const LONG_LEAST = 160;
/** Back by this much, it no longer does. */
const RELENT = 24;
/** How far a closed card gives way to the right. */
export const GIVE = 14;

/** Whether a finger that lands here may be about to swipe a card. */
export const isOnEdge = (x: number, windowWidth: number) =>
  x < EDGE || x > windowWidth - EDGE;

/**
 * Whose a press is once it has moved: the card's, or the page's for good, or not known yet.
 * A closed card has nothing on its left side, so to the right is the page's too.
 */
export const claim = (
  right: number,
  down: number,
  isClosed: boolean
): "card" | "page" | "unclear" => {
  const across = Math.abs(right);
  const along = Math.abs(down);
  if (along >= SLOP && along >= across) {
    return "page";
  }
  if (across < SLOP || across < along * SIDEWAYS) {
    return "unclear";
  }
  return right > 0 && isClosed ? "page" : "card";
};

/** Whether letting go would remove it, given whether it would have a moment ago. */
export const isFarEnough = (gap: number, width: number, was: boolean) =>
  gap >= Math.max(LONG_LEAST, width * LONG) - (was ? RELENT : 0);

/** What becomes of a card that is let go of. */
export const outcomeOf = ({
  gap,
  isFar,
  speed,
  width,
}: {
  gap: number;
  isFar: boolean;
  speed: number;
  width: number;
}): "close" | "open" | "remove" => {
  if (isFar || (speed >= THROW && gap >= width * THROW_FROM)) {
    return "remove";
  }
  if (speed <= -FLICK) {
    return "close";
  }
  return gap >= OPEN / 2 || (speed >= FLICK && gap >= FLICK_FROM)
    ? "open"
    : "close";
};

/** Where a card is that was pulled this far to the left. To the right it hardly gives. */
export const giveWay = (pulled: number) =>
  pulled < 0 ? -GIVE * (1 - Math.exp(pulled / 40)) : pulled;
