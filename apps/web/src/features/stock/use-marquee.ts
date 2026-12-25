import { useLayoutEffect, useRef } from "react";

import { isCalm } from "@/lib/motion";

/** Pixels per second: slow enough to read, and to press what goes by. */
const SPEED = 34;
/** How long a fling takes to lose most of its speed. */
const GLIDE_MS = 500;
/** Slower than this, in pixels per second, a fling is over. */
const SLOWEST = 20;
/**
 * Moved this far, a finger drags, and by this much more across than down it drags the track. The
 * drawer decides by the same numbers (AXIS_LOCK in Base UI), so that never both go along.
 */
const SLOP = 6;
const BIAS = 2;
/** A click that comes this soon after a drag is the end of that drag. */
const AFTER_DRAG_MS = 300;

const msOf = (px: number) => (px / SPEED) * 1000;

/** What can keep the track from running by itself. */
type Hold = "finger" | "fling" | "focus" | "mouse";

/** The track and where it is. The browser moves it for as long as nothing holds it. */
const makeTrack = (
  view: HTMLElement,
  set: HTMLElement,
  track: HTMLElement,
  startAt: string | undefined
) => {
  const holds = new Set<Hold>();
  let animation: Animation | undefined;
  let frame = 0;
  /** As they were measured last: how wide the set is, and where each thing in it begins. */
  let width = 0;
  let lefts: readonly number[] = [];

  const getItems = () =>
    [...set.children].filter((item) => item instanceof HTMLElement);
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
  /** The first ones stay left of the middle: before them, the end of the set would be seen. */
  const showInMiddle = ({ offsetLeft, offsetWidth }: HTMLElement) => {
    setPlace(Math.max(0, offsetLeft - (view.clientWidth - offsetWidth) / 2));
  };

  const run = () => {
    if (holds.size === 0 && !isCalm()) {
      animation?.play();
    } else {
      animation?.pause();
    }
  };
  const hold = (by: Hold) => {
    cancelAnimationFrame(frame);
    holds.delete("fling");
    holds.add(by);
    run();
  };
  const letGo = (by: Hold) => {
    holds.delete(by);
    run();
  };

  /**
   * Prices make things wider when they come. What it started with then stays where it is, or what
   * is in the middle once that is out of sight.
   */
  const measure = () => {
    if (set.offsetWidth === width || set.offsetWidth === 0) {
      return;
    }
    const items = getItems();
    const isFirst = animation === undefined;
    const place = getPlace();
    const opened = items.findIndex(({ dataset }) => dataset.item === startAt);
    const openedLeft = lefts[opened] ?? -1;
    const isSeen = openedLeft >= place && openedLeft < place + view.clientWidth;
    const kept = isSeen
      ? opened
      : lefts.findLastIndex((left) => left <= place + view.clientWidth / 2);
    const before = lefts[kept] ?? 0;
    width = set.offsetWidth;
    lefts = items.map(({ offsetLeft }) => offsetLeft);
    animation?.cancel();
    animation = track.animate(
      { transform: ["translateX(0)", `translateX(${-width}px)`] },
      { duration: msOf(width), iterations: Infinity }
    );
    const first = isFirst ? items[opened] : undefined;
    if (first) {
      showInMiddle(first);
    } else {
      setPlace(place + (lefts[kept] ?? before) - before);
    }
    run();
  };
  // Before it is painted, and whenever it changes from there.
  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(set);

  return {
    end: () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      animation?.cancel();
    },
    /** It goes on as fast as it was let go, slows down, and then runs by itself again. */
    fling: (pxPerSecond: number) => {
      let speed = pxPerSecond;
      let last: number | undefined;
      const step = (time: number) => {
        const passed = time - (last ?? time);
        last = time;
        setPlace(getPlace() + (speed * passed) / 1000);
        speed *= Math.exp(-passed / GLIDE_MS);
        if (Math.abs(speed) > SLOWEST) {
          frame = requestAnimationFrame(step);
        } else {
          letGo("fling");
        }
      };
      hold("fling");
      frame = requestAnimationFrame(step);
    },
    getPlace,
    hold,
    letGo,
    setPlace,
    showInMiddle,
  };
};

type Track = ReturnType<typeof makeTrack>;

/** A finger stops it, and can drag and fling it either way. So can a mouse. */
const followDrags = (view: HTMLElement, track: Track, signal: AbortSignal) => {
  let drag:
    | { from: number; id: number; isAcross: boolean; x: number; y: number }
    | undefined;
  /** The last moves, which say how fast it lets go. */
  let trail: { at: number; x: number }[] = [];
  let draggedAt = -Infinity;

  view.addEventListener(
    "pointerdown",
    ({ button, clientX, clientY, isPrimary, pointerId }) => {
      if (isPrimary && button === 0) {
        track.hold("finger");
        draggedAt = -Infinity;
        trail = [];
        drag = {
          from: track.getPlace(),
          id: pointerId,
          isAcross: false,
          x: clientX,
          y: clientY,
        };
      }
    },
    { signal }
  );
  /** Whether it is the track that a press drags, once it has moved far enough to tell. */
  const decide = (x: number, y: number) => {
    if (!drag || drag.isAcross) {
      return;
    }
    const across = Math.abs(x - drag.x);
    const down = Math.abs(y - drag.y);
    if (across >= SLOP && across > down + BIAS) {
      drag.isAcross = true;
      drag.x = x;
      view.setPointerCapture(drag.id);
    } else if (down >= SLOP) {
      // It pulls the drawer, and does so until it lets go.
      drag = undefined;
      track.letGo("finger");
    }
  };
  // The drawer goes by touches, and browsers send fewer of those than of pointer events: from
  // others, the two could come to different answers.
  view.addEventListener(
    "touchmove",
    ({ touches }) => {
      const touch = touches.item(0);
      if (touch) {
        decide(touch.clientX, touch.clientY);
      }
    },
    { passive: true, signal }
  );
  view.addEventListener(
    "pointermove",
    ({ clientX, clientY, pointerId, pointerType, timeStamp }) => {
      if (pointerType !== "touch") {
        decide(clientX, clientY);
      }
      if (drag?.id === pointerId && drag.isAcross) {
        track.setPlace(drag.from + drag.x - clientX);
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
    if (drag.isAcross) {
      draggedAt = timeStamp;
    }
    drag = undefined;
    track.letGo("finger");
    const first = trail.at(0);
    const last = trail.at(-1);
    // A finger that rested before it let go does not fling.
    if (
      type === "pointerup" &&
      first &&
      last &&
      last.at > first.at &&
      timeStamp - last.at < 60 &&
      !isCalm()
    ) {
      track.fling(((first.x - last.x) / (last.at - first.at)) * 1000);
    }
  };
  // On the window: a press can end outside it.
  window.addEventListener("pointerup", onLetGo, { signal });
  window.addEventListener("pointercancel", onLetGo, { signal });
  view.addEventListener(
    "click",
    (event) => {
      if (event.timeStamp - draggedAt < AFTER_DRAG_MS) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    { capture: true, signal }
  );
};

/** It waits under a mouse, and for the keyboard, which gets what it is on in the middle. */
const waitForOthers = (
  view: HTMLElement,
  track: Track,
  signal: AbortSignal
) => {
  view.addEventListener(
    "pointerenter",
    ({ pointerType }) => {
      if (pointerType === "mouse") {
        track.hold("mouse");
      }
    },
    { signal }
  );
  view.addEventListener(
    "pointerleave",
    () => {
      track.letGo("mouse");
    },
    { signal }
  );
  view.addEventListener(
    "focusin",
    ({ target }) => {
      if (target instanceof HTMLElement && target.matches(":focus-visible")) {
        track.hold("focus");
        track.showInMiddle(target);
      }
    },
    { signal }
  );
  view.addEventListener(
    "focusout",
    () => {
      track.letGo("focus");
    },
    { signal }
  );
};

/**
 * Lets a track run to the left without an end. It holds a set of things and after it the start of
 * that set again: once the whole set has gone by, it is back where it began and nobody can tell.
 *
 * It does not run by itself for those who asked for less motion, and can still be dragged.
 */
export const useMarquee = ({
  isOn,
  startAt,
}: {
  /** With a single thing in it, there is nowhere to go. */
  isOn: boolean;
  /** The `data-item` of what is in the middle in the beginning. */
  startAt: string | undefined;
}) => {
  /** What the track is seen through. */
  const viewRef = useRef<HTMLDivElement>(null);
  /** The set, which is the first thing in the track. */
  const setRef = useRef<HTMLDivElement>(null);
  const startAtRef = useRef(startAt);

  useLayoutEffect(() => {
    const view = viewRef.current;
    const set = setRef.current;
    const parent = set?.parentElement;
    const controller = new AbortController();
    const track =
      isOn && view && set && parent
        ? makeTrack(view, set, parent, startAtRef.current)
        : undefined;
    if (view && track) {
      followDrags(view, track, controller.signal);
      waitForOthers(view, track, controller.signal);
    }
    return () => {
      controller.abort();
      track?.end();
    };
  }, [isOn]);

  return { setRef, viewRef };
};
