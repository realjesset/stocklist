/*
 * Keeps the page's main button out from under the note of the switcher's tutorial
 * (tutorial-tour.ts). The note stays by the switcher, which does not scroll, so on a window
 * too short for the whole page it is the page that moves: it scrolls down until the element
 * marked `data-keep-clear` has come up clear of the note.
 */

/**
 * How long the scroll takes, in milliseconds. The browser's own smooth scroll goes by the
 * distance, and is over in a blink for one as short as this.
 */
const SCROLL_MS = 500;

export interface PageScroll {
  /** Scrolls the button clear of the note, with `gap` between them. */
  clearOf: (note: Element, gap: number) => void;
  /** Goes to the end of the scroll that is playing, at once. */
  finish: () => void;
  /** Leaves the page where the scroll that is playing has got to. */
  stop: () => void;
}

/**
 * Makes the page long enough to scroll to `top`, where it is not. The room stays when the
 * note goes, until the page itself does: taking it away would move what is on the screen.
 */
const makeRoomFor = (top: number, page: HTMLElement) => {
  const root = document.documentElement;
  const missing = top - (root.scrollHeight - root.clientHeight);
  if (missing > 0) {
    const { marginBottom } = getComputedStyle(page);
    page.style.marginBottom = `calc(${marginBottom} + ${Math.ceil(missing)}px)`;
  }
};

const jump = (top: number) => {
  window.scrollTo({ behavior: "instant", top });
};

/** One scroll plays at a time: a new one is measured from where the last one had got to. */
export const createPageScroll = (animate: boolean): PageScroll => {
  let playing: AbortController | undefined;
  let target = 0;

  const stop = () => {
    playing?.abort();
    playing = undefined;
  };

  const play = (from: number) => {
    const controller = new AbortController();
    playing = controller;
    const { signal } = controller;
    // The person's own scrolling comes first.
    for (const input of ["wheel", "touchmove"]) {
      window.addEventListener(input, stop, { passive: true, signal });
    }
    const startedAt = performance.now();
    let last = from;
    const step = (now: number) => {
      if (signal.aborted) {
        return;
      }
      // Moved by something else: the scrollbar, or a key.
      if (Math.abs(window.scrollY - last) > 1) {
        stop();
        return;
      }
      // A frame's time can be from just before the start.
      const t = Math.min(1, Math.max(0, (now - startedAt) / SCROLL_MS));
      jump(from + (target - from) * t * t * (3 - 2 * t));
      last = window.scrollY;
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        stop();
      }
    };
    requestAnimationFrame(step);
  };

  return {
    clearOf: (note, gap) => {
      stop();
      const button = document.querySelector("[data-keep-clear]");
      if (!button) {
        return;
      }
      const over = note.getBoundingClientRect();
      const under = button.getBoundingClientRect();
      const distance = under.bottom + gap - over.top;
      const apart =
        distance <= 0 ||
        under.top >= over.bottom ||
        under.right <= over.left ||
        under.left >= over.right;
      if (apart) {
        return;
      }
      const from = window.scrollY;
      target = from + distance;
      const page = button.closest("main");
      if (page) {
        makeRoomFor(target, page);
      }
      if (animate) {
        play(from);
      } else {
        jump(target);
      }
    },
    finish: () => {
      if (playing) {
        stop();
        jump(target);
      }
    },
    stop,
  };
};
