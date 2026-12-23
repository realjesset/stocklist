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

  // A trackpad's sideways scroll. One push is a step, however long it runs on.
  let scrolled = 0;
  let scrolledAt = 0;
  canvas.addEventListener(
    "wheel",
    (event) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) {
        return;
      }
      event.preventDefault();
      if (event.timeStamp - scrolledAt > PUSH_GAP) {
        scrolled = 0;
      }
      scrolledAt = event.timeStamp;
      scrolled += event.deltaX;
      if (Math.abs(scrolled) > PUSH) {
        on.onStep(scrolled > 0 ? 1 : -1);
        scrolled = 0;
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
