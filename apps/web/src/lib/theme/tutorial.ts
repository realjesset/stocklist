import type { DestroyReason, Driver, DriveStep, driver } from "driver.js";

import { getThemeState, otherMode, subscribeTheme } from "./store";
import { whenThemeSettles } from "./transition";

/*
 * The switcher's tutorial. One side of the switcher does two things, and the second is not
 * to be guessed: tapping the side that is already on flips light and dark. The first time
 * someone uses the switcher, a note above it says so and has them try it, there and back.
 *
 * driver.js draws the note. It and its styles are fetched at that first tap, and never by
 * someone who has been through the tutorial.
 */

const STORAGE_KEY = "stocklist-switcher-tutorial";

/** The ways of ending it that are the person's own: they did it, or they sent it away. */
const ENDED_BY_PERSON: ReadonlySet<DestroyReason | undefined> = new Set([
  "close",
  "done",
  "escape",
]);

/** How long a step shows as done before the next one, or the end, in milliseconds. */
const DONE_PAUSE_MS = 700;

/** Whether this person has been through it. Read from storage once. */
let seen: boolean | undefined;

const hasSeen = () => {
  if (seen === undefined) {
    try {
      seen = localStorage.getItem(STORAGE_KEY) !== null;
    } catch {
      // Storage is blocked: it shows once per visit.
      seen = false;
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
  /** Set when it is stopped before it shows. */
  cancelled: boolean;
  tour?: Driver;
}

let session: Session | undefined;

/** Lets the tutorial be offered again, unless a newer offer has taken this one's place. */
const release = (ended: Session) => {
  if (session === ended) {
    session = undefined;
  }
};

/**
 * Shows the tutorial on the switcher, in two steps that each wait for light and dark to be
 * flipped. The page stays as usable as it was: nothing is dimmed and nothing is blocked,
 * since what it teaches is to be watched happening on the page.
 */
const show = (
  createDriver: typeof driver,
  switcher: Element,
  current: Session
) => {
  const from = getThemeState().selected.mode;
  let mode = from;
  /** How many times light and dark were flipped since it showed. */
  let flips = 0;
  /** The step that was last told it is done, so that none is told twice. */
  let completed = -1;

  /** Both steps sit above the switcher, their right edges in line with its own. */
  const step = (instruction: string): DriveStep => ({
    element: switcher,
    popover: {
      align: "end",
      instruction,
      side: "top",
      title: "Light and dark",
    },
  });
  const steps = [
    step(`Tap the same side again for ${otherMode(from)} mode.`),
    step(`And once more to go back to ${from}.`),
  ];

  /** Completes the step that shows if its flip has been made, however early it came. */
  const catchUp = () => {
    const index = tour.getActiveIndex();
    if (index !== undefined && flips > index && completed < index) {
      completed = index;
      tour.advance();
    }
  };

  const stopWatching = subscribeTheme(() => {
    const { selected } = getThemeState();
    if (selected.mode !== mode) {
      ({ mode } = selected);
      flips += 1;
      catchUp();
    }
  });

  const tour = createDriver({
    advanceDelay: DONE_PAUSE_MS,
    allowPageInteraction: true,
    animate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    closeBtnLabel: "Close the tutorial",
    // The keyboard stays on the switcher, which is what there is to press.
    focus: "none",
    onDestroyed: (_element, _step, { reason }) => {
      stopWatching();
      release(current);
      if (ENDED_BY_PERSON.has(reason)) {
        markSeen();
      }
    },
    // A flip made while the step before was still showing as done.
    onHighlighted: catchUp,
    onPrevClick: () => {
      // There is no going back: the first step would ask for the mode the page is in.
    },
    overlayOpacity: 0,
    popoverClass: "switcher-tutorial",
    popoverOffset: 12,
    scrollIntoView: false,
    showButtons: ["close"],
    showProgress: true,
    stagePadding: 0,
    steps,
  });
  tour.drive();
  return tour;
};

const begin = async (current: Session) => {
  try {
    const [{ driver: createDriver }] = await Promise.all([
      import("driver.js"),
      import("driver.js/dist/driver.css"),
      import("./tutorial.css"),
    ]);
    // The tap that asked for it is still changing the theme: it shows on the settled page.
    whenThemeSettles(() => {
      if (current.cancelled) {
        return;
      }
      const switcher = document.querySelector("[data-theme-switcher]");
      if (switcher) {
        current.tour = show(createDriver, switcher, current);
      } else {
        release(current);
      }
    });
  } catch {
    // It could not be fetched. The switcher works without it, and the next tap asks again.
    release(current);
  }
};

/**
 * Starts the tutorial for someone who has not been through it. Called at every tap on the
 * switcher: it does nothing while one is on its way or showing, and nothing ever after.
 */
export const offerSwitcherTutorial = () => {
  if (session || hasSeen()) {
    return;
  }
  session = { cancelled: false };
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
  current.tour?.destroy();
};
