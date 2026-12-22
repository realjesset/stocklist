import { whenThemeSettles } from "./transition";
import type { SwitcherTour } from "./tutorial-tour";

/*
 * The switcher's tutorial. One side of the switcher does two things, and the second is not
 * to be guessed: tapping the side that is already on flips light and dark. The first time
 * someone uses the switcher, a note by it says so and has them try it, there and back.
 *
 * This is the part everyone gets: who is offered it, and when. The note itself, and
 * driver.js to draw it, are in tutorial-tour.ts, which is fetched at that first tap and
 * never by someone who has been through the tutorial.
 */

const STORAGE_KEY = "stocklist-switcher-tutorial";

/**
 * How long after the tap that asked for it the note may still come up, in milliseconds. On a
 * connection too slow for that it waits for a later tap.
 */
const OFFER_LASTS_MS = 4000;

/**
 * Set once this person is known to have been through it. Until then storage is asked at
 * every tap: they may have been through it in another tab since.
 */
let seen = false;

const hasSeen = () => {
  if (!seen) {
    try {
      seen = localStorage.getItem(STORAGE_KEY) !== null;
    } catch {
      // Storage is blocked: it shows once per visit.
    }
  }
  return seen;
};

const markSeen = () => {
  seen = true;
  try {
    localStorage.setItem(STORAGE_KEY, "1");
  } catch {
    // Storage is blocked: it is remembered for this visit only.
  }
};

/** One offer of the tutorial, from the tap that asked for it to its end. */
interface Session {
  /** Set when it is stopped, before it shows or while it does. */
  cancelled: boolean;
  /** When the tap that asked for it was made, by `performance.now()`. */
  offeredAt: number;
  tour?: SwitcherTour;
}

let session: Session | undefined;

/** Whether an offer has gone so long without its note that it no longer stands. */
const isStale = (offer: Session) =>
  !offer.tour && performance.now() - offer.offeredAt > OFFER_LASTS_MS;

/** Lets the tutorial be offered again, unless a newer offer has taken this one's place. */
const release = (ended: Session) => {
  if (session === ended) {
    session = undefined;
  }
};

/**
 * Not a static import on purpose: this is the split that keeps the note and driver.js out of
 * what everyone downloads. Nothing if it could not be fetched: the switcher works without
 * it, and the next tap asks again.
 */
const fetchTour = async () => {
  try {
    return await import("./tutorial-tour");
  } catch {
    return null;
  }
};

const begin = async (current: Session) => {
  const fetched = await fetchTour();
  if (current.cancelled) {
    return;
  }
  if (!fetched || isStale(current)) {
    release(current);
    return;
  }
  // The tap that asked for it is still changing the theme: it shows on the settled page.
  whenThemeSettles(() => {
    if (current.cancelled) {
      return;
    }
    const switcher = document.querySelector("[data-theme-switcher]");
    if (!switcher || hasSeen()) {
      release(current);
      return;
    }
    current.tour = fetched.showSwitcherTour(switcher, (byPerson) => {
      release(current);
      if (byPerson) {
        markSeen();
      }
    });
  });
};

/**
 * Starts the tutorial for someone who has not been through it. Called at every tap on the
 * switcher: it does nothing while one is on its way or showing, and nothing ever after.
 */
export const offerSwitcherTutorial = () => {
  if ((session && !isStale(session)) || hasSeen()) {
    return;
  }
  if (session) {
    // Its fetch has outlasted it. This tap asks afresh, and gets what that fetch brings.
    session.cancelled = true;
  }
  session = { cancelled: false, offeredAt: performance.now() };
  void begin(session);
};

/** Takes the tutorial off the page, to be offered again: the switcher is going away. */
export const stopSwitcherTutorial = () => {
  if (!session) {
    return;
  }
  const current = session;
  session = undefined;
  current.cancelled = true;
  current.tour?.stop();
};

/**
 * The buttons of the note that is showing. A tap on one made while a theme change plays
 * lands on <html>, as taps on the switcher do, and the switcher hands it on.
 */
export const switcherTutorialButtons = (): HTMLElement[] => {
  const close = session?.tour?.closeButton();
  return close ? [close] : [];
};
