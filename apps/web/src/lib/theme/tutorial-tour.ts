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

/** The space between the note and what it is next to, in CSS pixels. */
const NOTE_GAP = 12;

/** How long the page takes to scroll its button clear of the note, in milliseconds. */
const SCROLL_MS = 500;

/**
 * Scrolls the page down by `distance`, easing in and out. The browser's own smooth scroll goes
 * by the distance, and is over in a blink for one as short as this. Stops where it is when
 * something else scrolls the page: the person's own scrolling comes first.
 */
const glide = (distance: number, signal: AbortSignal) => {
  const root = document.documentElement;
  const from = window.scrollY;
  const to = Math.min(from + distance, root.scrollHeight - root.clientHeight);
  const startedAt = performance.now();
  let last = from;
  const step = (now: number) => {
    if (signal.aborted || Math.abs(window.scrollY - last) > 1) {
      return;
    }
    // A frame's time can be from just before the start.
    const t = Math.min(1, Math.max(0, (now - startedAt) / SCROLL_MS));
    window.scrollTo({
      behavior: "instant",
      top: from + (to - from) * t * t * (3 - 2 * t),
    });
    last = window.scrollY;
    if (t < 1) {
      requestAnimationFrame(step);
    }
  };
  requestAnimationFrame(step);
};

/**
 * A window wider than tall, below the `lg` layout: a phone on its side. There is no room
 * above the switcher that the page's own button is not in, so the note sits beside it.
 * tutorial.css shapes the note by the same query.
 */
const BESIDE_QUERY = "(orientation: landscape) and (width < 64rem)";

/**
 * Scrolls the page up until the element it marks with `data-keep-clear`, its main button, is
 * out from under the note. The note stays by the switcher, which does not scroll.
 */
const scrollClearOf = (
  note: Element,
  animate: boolean,
  signal: AbortSignal
) => {
  const button = document.querySelector("[data-keep-clear]");
  if (!button) {
    return;
  }
  const over = note.getBoundingClientRect();
  const under = button.getBoundingClientRect();
  const covered =
    under.top < over.bottom &&
    under.bottom > over.top &&
    under.left < over.right &&
    under.right > over.left;
  if (!covered) {
    return;
  }
  const distance = under.bottom - over.top + NOTE_GAP;
  if (animate) {
    glide(distance, signal);
  } else {
    window.scrollBy({ behavior: "instant", top: distance });
  }
};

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
  const listeners = new AbortController();
  let closeButton: HTMLElement | undefined;
  /**
   * Set when the note comes up or changes sides, until it has been placed. Not at every
   * placement: scrolling places it again, and the person may scroll wherever they like.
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
    animate,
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
    onPopoverPositioned: ({ wrapper }) => {
      // For the times it is placed again without a new step being shown.
      unmark();
      if (toClear) {
        toClear = false;
        scrollClearOf(wrapper, animate, listeners.signal);
      }
    },
    onPopoverRender: ({ closeButton: button, description, wrapper }) => {
      closeButton = button;
      toClear = true;
      // driver.js leaves its placeholder in a description that is not given, and the note
      // would be described by it.
      description.textContent = "";
      // The note of the step before is gone from the page.
      sizeWatch.disconnect();
      sizeWatch.observe(wrapper);
    },
    overlayOpacity: 0,
    popoverClass: "switcher-tutorial",
    popoverOffset: NOTE_GAP,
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
