import { driver } from "driver.js";
import type { DriveStep, Popover } from "driver.js";

import "driver.js/dist/driver.css";
// After driver.js's own stylesheet, which it restyles.
import "./tutorial.css";

import { getThemeState, otherMode, subscribeTheme } from "./store";

/*
 * The note of the switcher's tutorial, drawn by driver.js: two steps that each wait for
 * light and dark to be flipped. tutorial.ts decides who gets to see it and fetches this
 * module, driver.js and the styles with it, only for them.
 */

/** How long a step shows as done before the next one, or the end, in milliseconds. */
const DONE_PAUSE_MS = 700;

/**
 * A window wider than tall, below the `lg` layout: a phone on its side. There is no room
 * above the switcher that the page's own button is not in, so the note sits beside it.
 * tutorial.css shapes the note by the same query.
 */
const BESIDE_QUERY = "(orientation: landscape) and (width < 64rem)";

export interface SwitcherTour {
  /** The note's close button, for as long as the note shows. */
  closeButton: () => HTMLElement | undefined;
  /** Takes the note off the page, without it counting as seen. */
  stop: () => void;
}

/**
 * Shows the tutorial on the switcher. The page stays as usable as it was: nothing is dimmed
 * and nothing is blocked, since what it teaches is to be watched happening on the page.
 * `onEnd` is told whether the person ended it themselves, by doing it or by sending it away.
 */
export const showSwitcherTour = (
  switcher: Element,
  onEnd: (byPerson: boolean) => void
): SwitcherTour => {
  const from = getThemeState().selected.mode;
  const beside = window.matchMedia(BESIDE_QUERY);
  const listeners = new AbortController();
  let closeButton: HTMLElement | undefined;
  let byPerson = false;

  const side = () => (beside.matches ? "left" : "top");
  /** Its far edge in line with the switcher's own: the right one above it, the bottom one beside. */
  const note = (instruction: string): Popover => ({
    align: "end",
    instruction,
    side: side(),
    title: "Light and dark",
  });
  const notes = [
    note(`Tap the same side again for ${otherMode(from)} mode.`),
    note(`And once more to go back to ${from}.`),
  ];
  const steps: DriveStep[] = notes.map((popover) => ({
    element: switcher,
    popover,
  }));

  const dismiss = () => {
    byPerson = true;
    tour.destroy();
  };

  /** Whether the page is in the mode it was in when the note came up. */
  const isBack = () => getThemeState().selected.mode === from;

  /** Completes the step that shows once the page is in the mode it asks for. */
  const catchUp = () => {
    const first = tour.getActiveIndex() === 0;
    if (first !== isBack()) {
      tour.advance();
    }
  };

  /** The note changes size with the skin and the window; driver.js only follows the switcher. */
  const sizeWatch = new ResizeObserver(() => {
    tour.refresh();
  });

  const tour = driver({
    advanceDelay: DONE_PAUSE_MS,
    // Its arrow keys would shake the note from anywhere on the page. Escape is listened for
    // below.
    allowKeyboardControl: false,
    allowPageInteraction: true,
    animate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    closeBtnLabel: "Close the tutorial",
    // The keyboard stays on the switcher, which is what there is to press.
    focus: "none",
    onCloseClick: dismiss,
    onDestroyed: () => {
      listeners.abort();
      sizeWatch.disconnect();
      stopWatching();
      onEnd(byPerson);
    },
    // A flip made while the step before was still showing as done.
    onHighlighted: catchUp,
    onNextClick: () => {
      // Flipped back while the first step was still showing as done: both have been tried,
      // and the second step would ask for the mode the page is in.
      if (tour.isLastStep() || isBack()) {
        dismiss();
      } else {
        tour.moveNext();
      }
    },
    onPopoverPositioned: () => {
      // driver.js marks what it points at as a button that has opened a dialog, at each
      // step and before this. The switcher is a group, and opens nothing.
      switcher.removeAttribute("aria-haspopup");
      switcher.removeAttribute("aria-expanded");
    },
    onPopoverRender: ({ closeButton: button, description, wrapper }) => {
      closeButton = button;
      // driver.js leaves its placeholder in a description that is not given, and the note
      // would be described by it.
      description.textContent = "";
      sizeWatch.observe(wrapper);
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

  const stopWatching = subscribeTheme(catchUp);
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") {
        dismiss();
      }
    },
    { signal: listeners.signal }
  );
  beside.addEventListener(
    "change",
    () => {
      // The step that shows is driver.js's own copy of the one it was given.
      for (const placed of [...notes, tour.getActiveStep()?.popover]) {
        if (placed) {
          placed.side = side();
        }
      }
      tour.refresh();
    },
    { signal: listeners.signal }
  );

  tour.drive();

  return {
    closeButton: () => (tour.isActive() ? closeButton : undefined),
    stop: () => {
      tour.destroy();
    },
  };
};
