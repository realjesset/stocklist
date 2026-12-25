import { useEffect, useRef } from "react";

import { isCalm } from "@/lib/motion";

/** Pixels per second: slow enough to read, and to press what goes by. */
const SPEED = 34;
/** Moved further than this, a finger drags it. Before that, it is about to press something. */
const SLOP = 6;
/** How long a fling takes to lose most of its speed. */
const GLIDE_MS = 320;
/** Slower than this, in pixels per second, a fling is over. */
const SLOWEST = 20;

const msOf = (px: number) => (px / SPEED) * 1000;

/** Sets a track in motion behind its window. Returns what ends it. */
const start = (
  view: HTMLElement,
  track: HTMLElement,
  set: HTMLElement,
  startAt: string | undefined
) => {
  const controller = new AbortController();
  const { signal } = controller;
  let animation: Animation | undefined;
  let width = 0;
  let glide = 0;
  let isHovered = false;
  let isFocused = false;
  let drag:
    | { from: number; id: number; isMoving: boolean; x: number; y: number }
    | undefined;
  /** The last moves of the finger, which say how fast it lets go. */
  let trail: { at: number; x: number }[] = [];
  let wasDragged = false;

  /** How far it is, in pixels. */
  const getPlace = () =>
    width === 0
      ? 0
      : ((Number(animation?.currentTime ?? 0) / 1000) * SPEED) % width;
  const setPlace = (px: number) => {
    if (animation && width > 0) {
      animation.currentTime = msOf(((px % width) + width) % width);
    }
  };
  /**
   * Where a thing has to be to have it in the middle. The first ones stay left of that: what would
   * be seen before them is the end of the set.
   */
  const middleOf = ({ offsetLeft, offsetWidth }: HTMLElement) =>
    Math.max(0, offsetLeft - (view.clientWidth - offsetWidth) / 2);
  const run = () => {
    if (drag || isHovered || isFocused || isCalm()) {
      animation?.pause();
    } else {
      animation?.play();
    }
  };
  const stop = () => {
    cancelAnimationFrame(glide);
    animation?.pause();
  };

  const observer = new ResizeObserver(() => {
    if (set.offsetWidth === width || set.offsetWidth === 0) {
      return;
    }
    const first = [...set.children].find(
      (item) => item instanceof HTMLElement && item.dataset.item === startAt
    );
    const isFirst = animation === undefined;
    const place =
      isFirst && first instanceof HTMLElement ? middleOf(first) : getPlace();
    width = set.offsetWidth;
    animation?.cancel();
    animation = track.animate(
      { transform: ["translateX(0)", `translateX(${-width}px)`] },
      { duration: msOf(width), iterations: Infinity }
    );
    setPlace(place);
    run();
  });
  observer.observe(set);

  /** It goes on as fast as it was let go, slows down, and then runs by itself again. */
  const fling = (speed: number) => {
    let place = getPlace();
    let last = performance.now();
    let now = speed;
    const step = (time: number) => {
      const passed = Math.max(0, time - last);
      last = time;
      place += (now * passed) / 1000;
      now *= Math.exp(-passed / GLIDE_MS);
      setPlace(place);
      if (Math.abs(now) > SLOWEST) {
        glide = requestAnimationFrame(step);
      } else {
        run();
      }
    };
    glide = requestAnimationFrame(step);
  };

  view.addEventListener(
    "pointerdown",
    ({ button, clientX, clientY, isPrimary, pointerId }) => {
      if (!isPrimary || button !== 0) {
        return;
      }
      stop();
      wasDragged = false;
      trail = [];
      drag = {
        from: getPlace(),
        id: pointerId,
        isMoving: false,
        x: clientX,
        y: clientY,
      };
    },
    { signal }
  );
  view.addEventListener(
    "pointermove",
    ({ clientX, clientY, pointerId, timeStamp }) => {
      if (drag?.id !== pointerId) {
        return;
      }
      const across = Math.abs(clientX - drag.x);
      // Down is for the drawer, which goes along with the finger.
      if (
        !drag.isMoving &&
        across > SLOP &&
        across > Math.abs(clientY - drag.y)
      ) {
        drag.isMoving = true;
        wasDragged = true;
        drag.x = clientX;
        view.setPointerCapture(pointerId);
      }
      if (drag.isMoving) {
        setPlace(drag.from + drag.x - clientX);
        trail = [
          ...trail.filter(({ at }) => timeStamp - at < 100),
          { at: timeStamp, x: clientX },
        ];
      }
    },
    { signal }
  );
  const onLetGo = ({ pointerId, timeStamp, type }: PointerEvent) => {
    if (drag?.id !== pointerId) {
      return;
    }
    const { isMoving } = drag;
    drag = undefined;
    const first = trail.at(0);
    const last = trail.at(-1);
    // A finger that rested before it let go does not fling.
    if (
      isMoving &&
      type === "pointerup" &&
      first &&
      last &&
      last.at > first.at &&
      timeStamp - last.at < 60 &&
      !isCalm()
    ) {
      fling(((first.x - last.x) / (last.at - first.at)) * 1000);
    } else {
      run();
    }
  };
  // On the window: a press can end outside it.
  window.addEventListener("pointerup", onLetGo, { signal });
  window.addEventListener("pointercancel", onLetGo, { signal });
  view.addEventListener(
    "click",
    (event) => {
      // The keyboard presses too, without having dragged anything.
      if (wasDragged && event.detail > 0) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    { capture: true, signal }
  );

  const onMouse = ({ pointerType, type }: PointerEvent) => {
    if (pointerType === "mouse") {
      isHovered = type === "pointerenter";
      cancelAnimationFrame(glide);
      run();
    }
  };
  view.addEventListener("pointerenter", onMouse, { signal });
  view.addEventListener("pointerleave", onMouse, { signal });
  view.addEventListener(
    "focusin",
    ({ target }) => {
      if (
        target instanceof HTMLElement &&
        target.matches(":focus-visible") &&
        target.parentElement
      ) {
        isFocused = true;
        stop();
        setPlace(middleOf(target.parentElement));
      }
    },
    { signal }
  );
  view.addEventListener(
    "focusout",
    () => {
      if (isFocused) {
        isFocused = false;
        run();
      }
    },
    { signal }
  );

  return () => {
    controller.abort();
    observer.disconnect();
    cancelAnimationFrame(glide);
    animation?.cancel();
  };
};

/**
 * Lets a track run to the left without an end. It holds a set of things and after it the start of
 * that set again: once the whole set has gone by, it is back where it began and nobody can tell.
 *
 * The browser moves it by itself, and it stops for whoever wants something from it: under a
 * finger, which can also drag and fling it either way, under a mouse, and for the keyboard. It
 * does not move by itself for those who asked for less motion, and can still be dragged.
 */
export const useMarquee = ({
  isOn,
  startAt,
}: {
  /** With a single thing in it, there is nowhere to go. */
  isOn: boolean;
  /** What is in the middle in the beginning. */
  startAt: string | undefined;
}) => {
  /** What the track is seen through. */
  const windowRef = useRef<HTMLDivElement>(null);
  /** The set, which is the first thing in the track. */
  const setRef = useRef<HTMLUListElement>(null);
  const startAtRef = useRef(startAt);

  useEffect(() => {
    const view = windowRef.current;
    const set = setRef.current;
    const track = set?.parentElement;
    return isOn && view && set && track
      ? start(view, track, set, startAtRef.current)
      : undefined;
  }, [isOn]);

  return { setRef, windowRef };
};
