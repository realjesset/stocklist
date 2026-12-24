/*
 * Fingers, mouse and trackpad on the canvas, told apart as taps, drags and steps. All of it is
 * in pixels: what those do to the wheel is up to the scene.
 */

/** Less than this between press and release, in pixels, is a tap. */
const TAP = 8;
/** Held still for this long before letting go, in milliseconds, it is no throw. */
const PAUSE = 80;
/** Sideways scroll, in pixels, that makes a step. */
const PUSH = 90;
/** A scroll after this long, in milliseconds, is another push. */
const PUSH_GAP = 180;
/** What a wheel event's `deltaMode` is when it counts in lines, and in pages. */
const IN_LINES = 1;
const IN_PAGES = 2;
/** A line in pixels. A notch of a wheel is three lines: as far as other browsers send it. */
const LINE = 40;

/**
 * A wheel's sideways scroll in pixels, whatever it counts in. Some browsers send a mouse's wheel
 * in lines, and a page is as wide as what is scrolled.
 */
export const pixelsOf = (delta: number, mode: number, page: number) => {
  if (mode === IN_LINES) {
    return delta * LINE;
  }
  return mode === IN_PAGES ? delta * page : delta;
};
/** Takes a scroll's sideways pixels and its time, and returns the step it makes, or 0. */
export type Pushes = (deltaX: number, timeStamp: number) => -1 | 0 | 1;

/** A push is past its top once it scrolls at this share of its fastest. */
const FADED = 0.5;
/** This many times faster again than at its slowest since, the fingers may be pushing anew. */
const QUICKER = 1.5;
/** And faster by this much, in pixels per millisecond: what runs on is never quite even. */
const QUICKER_BY = 0.25;
/** Scrolls in a row that have to be that fast. One alone can be two that arrived as one. */
const QUICKER_FOR = 2;

/**
 * Tells the pushes of a trackpad's sideways scroll apart. One push is one step, however long it
 * runs on: after the fingers are lifted, the trackpad goes on scrolling for a second or so, ever
 * slower. The next step takes a pause, a push back the other way, or a scroll that has slowed
 * down and picks up speed again: only fingers do that.
 */
export const createPushes = (): Pushes => {
  let scrolled = 0;
  let scrolledAt = -Infinity;
  /** The way of the step that this push has made. */
  let stepped: -1 | 0 | 1 = 0;
  /** How fast the push went since its step, in pixels per millisecond. */
  let fastest = 0;
  let slowest = Infinity;
  /** Scrolls in a row that picked up speed. */
  let quicker = 0;

  return (deltaX, timeStamp) => {
    const passed = timeStamp - scrolledAt;
    if (passed > PUSH_GAP) {
      scrolled = 0;
      stepped = 0;
    }
    scrolledAt = timeStamp;
    if (stepped !== 0 && deltaX > 0 === stepped > 0) {
      const speed = Math.abs(deltaX) / Math.max(1, passed);
      const anew =
        slowest <= fastest * FADED && speed > slowest * QUICKER + QUICKER_BY;
      quicker = anew ? quicker + 1 : 0;
      if (quicker < QUICKER_FOR) {
        if (!anew) {
          fastest = Math.max(fastest, speed);
          slowest = Math.min(slowest, speed);
        }
        // Still the push that made the step. It also ends a push back that came to nothing.
        scrolled = 0;
        return 0;
      }
      stepped = 0;
    }
    scrolled += deltaX;
    if (Math.abs(scrolled) <= PUSH) {
      return 0;
    }
    stepped = scrolled > 0 ? 1 : -1;
    scrolled = 0;
    fastest = 0;
    slowest = Infinity;
    quicker = 0;
    return stepped;
  };
};

/** After `onGrab` comes either `onTap`, or `onDrop` with or without drags before it. */
export interface Gestures {
  /** Pixels since the press. */
  onDrag: (moved: number) => void;
  /** Pixels per millisecond; 0 if it was held still or cancelled. */
  onDrop: (speed: number) => void;
  onGrab: () => void;
  /** Where the mouse is, from -0.5 to 0.5 across the canvas, and beyond in a drag that leaves it. */
  onHover: (x: number, y: number) => void;
  onStep: (way: -1 | 1) => void;
  onTap: (event: PointerEvent) => void;
}

interface Press {
  at: number;
  /** Once it has moved further than a tap does. Back where it began, it still is a drag. */
  dragged: boolean;
  id: number;
  moved: number;
  speed: number;
  x: number;
}

/** Returns what stops it. */
export const listen = (canvas: HTMLCanvasElement, on: Gestures) => {
  const listeners = new AbortController();
  const { signal } = listeners;
  let press: Press | undefined;
  /** The canvas on the page, not in the window: scrolling does not change it. */
  let page:
    | { height: number; left: number; top: number; width: number }
    | undefined;

  // Not at every move, where it would make the browser lay out the page.
  const measure = () => {
    const { height, left, top, width } = canvas.getBoundingClientRect();
    page =
      width > 0 && height > 0
        ? {
            height,
            left: left + window.scrollX,
            top: top + window.scrollY,
            width,
          }
        : undefined;
  };

  const release = () => {
    press = undefined;
    canvas.style.cursor = "";
  };

  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (press || event.button !== 0) {
        return;
      }
      canvas.setPointerCapture(event.pointerId);
      press = {
        at: event.timeStamp,
        dragged: false,
        id: event.pointerId,
        moved: 0,
        speed: 0,
        x: event.clientX,
      };
      on.onGrab();
    },
    { signal }
  );
  canvas.addEventListener("pointerenter", measure, { signal });
  // It also calls once at the start: a mouse that is there already does not enter any more.
  const sizes = new ResizeObserver(measure);
  sizes.observe(canvas);
  canvas.addEventListener(
    "pointermove",
    (event) => {
      if (page && event.pointerType === "mouse") {
        on.onHover(
          (event.pageX - page.left) / page.width - 0.5,
          (event.pageY - page.top) / page.height - 0.5
        );
      }
      if (event.pointerId !== press?.id) {
        return;
      }
      const moved = event.clientX - press.x;
      if (!press.dragged && Math.abs(moved) < TAP) {
        return;
      }
      const passed = Math.max(1, event.timeStamp - press.at);
      press.speed = (press.speed + (moved - press.moved) / passed) / 2;
      press.at = event.timeStamp;
      press.dragged = true;
      press.moved = moved;
      canvas.style.cursor = "grabbing";
      on.onDrag(moved);
    },
    { signal }
  );
  canvas.addEventListener(
    "pointerup",
    (event) => {
      if (event.pointerId !== press?.id) {
        return;
      }
      const { at, dragged, speed } = press;
      release();
      if (dragged) {
        on.onDrop(event.timeStamp - at < PAUSE ? speed : 0);
      } else {
        on.onTap(event);
      }
    },
    { signal }
  );
  canvas.addEventListener(
    "pointercancel",
    (event) => {
      if (event.pointerId !== press?.id) {
        return;
      }
      release();
      on.onDrop(0);
    },
    { signal }
  );
  // After a release or a cancel there is no press left, and this does nothing. It is for a
  // capture that is lost without either: the press would stay, and no other could begin.
  canvas.addEventListener(
    "lostpointercapture",
    (event) => {
      if (event.pointerId !== press?.id) {
        return;
      }
      release();
      on.onDrop(0);
    },
    { signal }
  );

  // A trackpad's sideways scroll.
  const stepOf = createPushes();
  canvas.addEventListener(
    "wheel",
    (event) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) {
        return;
      }
      event.preventDefault();
      const way = stepOf(
        pixelsOf(event.deltaX, event.deltaMode, page?.width ?? 0),
        event.timeStamp
      );
      if (way !== 0) {
        on.onStep(way);
      }
    },
    { passive: false, signal }
  );

  return () => {
    listeners.abort();
    sizes.disconnect();
    release();
  };
};
