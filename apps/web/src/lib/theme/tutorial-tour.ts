import { driver } from "driver.js";
import type { DriveStep, Popover } from "driver.js";

import "driver.js/dist/driver.css";
// After driver.js's own stylesheet, which it restyles.
import "./tutorial.css";

import { getThemeState, otherMode, subscribeTheme } from "./store";
import { whenThemeSettles } from "./transition";
import { createPageScroll } from "./tutorial-scroll";

/*
 * The note of the switcher's tutorial, drawn by driver.js: two steps that each wait for
 * light and dark to be flipped. tutorial.ts decides who gets to see it and fetches this
 * module, driver.js and the styles with it, only for them.
 */

/** How long a step shows as done before the next one, or the end, in milliseconds. */
const DONE_PAUSE_MS = 700;

/** The space between the note and what it is next to, in rem. */
const NOTE_GAP = 0.75;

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
  const animate = !window.matchMedia("(prefers-reduced-motion: reduce)")
    .matches;
  const pageScroll = createPageScroll(animate);
  const { fontSize } = getComputedStyle(document.documentElement);
  const gap = NOTE_GAP * Number(fontSize.replace("px", ""));
  const listeners = new AbortController();
  let noteBox: Element | undefined;
  let closeButton: HTMLElement | undefined;
  /**
   * Set when the note comes up, changes size or changes sides, until it has been placed. Not
   * at every placement: scrolling places it again, and the person may scroll wherever they
   * like. Nor when the window changes size: a phone's does as its address bar slides away.
   */
  let toClear = false;
  let byPerson = false;

  const side = () => (beside.matches ? "left" : "top");
  const note = (instruction: string): Popover => ({
    // Its far edge in line with the switcher's own: the right one above it, the bottom one
    // beside it.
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
    const onClose = document.activeElement === closeButton;
    tour.destroy();
    // driver.js puts the keyboard back where it was before the note, but only knows where
    // that was for its first step. Someone who closed the note from it goes to the switcher.
    if (onClose && document.activeElement === document.body) {
      switcher.querySelector<HTMLElement>("[aria-pressed='true']")?.focus();
    }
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

  /**
   * driver.js marks what it points at as a button that has opened a dialog, each time it
   * shows a step and after it has placed the note. The switcher is a group, and opens nothing.
   */
  const unmark = () => {
    for (const mark of ["aria-haspopup", "aria-expanded", "aria-controls"]) {
      switcher.removeAttribute(mark);
    }
  };

  /**
   * Scrolls the page's button clear of the note. Not under a theme change: the old theme's
   * picture stays where it was taken, and the two would come apart.
   */
  const clearButton = () => {
    whenThemeSettles(() => {
      if (noteBox && !listeners.signal.aborted) {
        pageScroll.clearOf(noteBox, gap);
      }
    });
  };

  /** Whether the note's size has been reported once, which happens without it changing. */
  let sized = false;
  /** The note changes size with the skin and the window; driver.js only follows the switcher. */
  const sizeWatch = new ResizeObserver(() => {
    toClear ||= sized;
    sized = true;
    tour.refresh();
  });

  const tour = driver({
    advanceDelay: DONE_PAUSE_MS,
    // Its arrow keys would shake the note from anywhere on the page. Escape is listened for
    // below.
    allowKeyboardControl: false,
    allowPageInteraction: true,
    animate,
    closeBtnLabel: "Close the tutorial",
    // The keyboard stays on the switcher, which is what there is to press.
    focus: "none",
    onCloseClick: dismiss,
    onDestroyed: () => {
      listeners.abort();
      pageScroll.stop();
      sizeWatch.disconnect();
      stopWatching();
      onEnd(byPerson);
    },
    onNextClick: () => {
      // Flipped back while the first step was still showing as done: both have been tried,
      // and the second step would ask for the mode the page is in.
      if (tour.isLastStep() || isBack()) {
        dismiss();
        return;
      }
      // The note is made anew for the next step. Someone on its close button stays on it.
      const onClose = document.activeElement === closeButton;
      tour.moveNext();
      unmark();
      if (onClose) {
        closeButton?.focus();
      }
    },
    onPopoverPositioned: () => {
      // For the times it is placed again without a new step being shown.
      unmark();
      if (toClear) {
        toClear = false;
        clearButton();
      }
    },
    onPopoverRender: ({ closeButton: button, description, wrapper }) => {
      noteBox = wrapper;
      closeButton = button;
      toClear = true;
      // driver.js leaves its placeholder in a description that is not given, and the note
      // would be described by it.
      description.textContent = "";
      // The note of the step before is gone from the page.
      sizeWatch.disconnect();
      sized = false;
      sizeWatch.observe(wrapper);
    },
    overlayOpacity: 0,
    popoverClass: "switcher-tutorial",
    popoverOffset: gap,
    scrollIntoView: false,
    showButtons: ["close"],
    showProgress: true,
    stagePadding: 0,
    steps,
  });

  const stopWatching = subscribeTheme(() => {
    catchUp();
    // Before the old theme's picture is taken, so that both have the page in one place. Last,
    // as completing a step can start a scroll.
    pageScroll.finish();
  });
  window.addEventListener(
    "keydown",
    (event) => {
      // Not an Escape that something else on the page has taken, or that ends typing.
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        !event.isComposing
      ) {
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
      toClear = true;
      tour.refresh();
    },
    { signal: listeners.signal }
  );

  tour.drive();
  unmark();

  return {
    closeButton: () => (tour.isActive() ? closeButton : undefined),
    stop: () => {
      tour.destroy();
    },
  };
};
