import { useEffect, useEffectEvent, useRef } from "react";
import type { PointerEvent } from "react";

import type { Way } from "./hand";

/** Less than this between press and release, in pixels, is a tap. */
const TAP = 6;
/** Let go beyond this, in pixels, the card goes. */
const FAR = 90;
/** So does one that is thrown, in pixels per millisecond. */
const THROWN = 0.3;

const DRAG_VARS = ["--x", "--y", "--tilt"] as const;

interface Press {
  at: number;
  dragging: boolean;
  element: HTMLElement;
  id: number;
  moved: number;
  speed: number;
  /** What shows on the card how far it leans. */
  stamps: NodeListOf<HTMLElement>;
  /** 1 when it is held above its middle, and -1 below: it swings from where it is held. */
  swing: number;
  x: number;
  y: number;
}

const clearPress = ({ dragging, element, id, stamps }: Press) => {
  if (dragging && element.hasPointerCapture(id)) {
    element.releasePointerCapture(id);
  }
  // From here the stylesheet has it, which moves it on from where it is.
  for (const name of DRAG_VARS) {
    element.style.removeProperty(name);
  }
  for (const stamp of stamps) {
    stamp.style.removeProperty("--lean");
  }
  delete element.dataset.dragging;
};

/**
 * Horizontal swipe gesture on the front stock card. Moves it via inline custom properties while
 * held, and hands it back to the stylesheet on release so it flies out or springs back from there.
 */
export const useDrag = ({
  enabled,
  onDecide,
  onEnd,
  onLean,
  onStart,
}: {
  enabled: boolean;
  onDecide: (way: Way) => void;
  onEnd?: () => void;
  /** How far it is dragged to a side: from -1 for left to 1 for right. */
  onLean: (lean: number) => void;
  onStart?: () => void;
}) => {
  const press = useRef<Press>(null);

  const resetDrag = useEffectEvent((wasDragging: boolean) => {
    onLean(0);
    if (wasDragging) {
      onEnd?.();
    }
  });

  // If the card leaves the front mid-drag (e.g. via keyboard), drop inline vars so it can fly.
  useEffect(() => {
    if (!enabled && press.current) {
      const { dragging } = press.current;
      clearPress(press.current);
      press.current = null;
      resetDrag(dragging);
    }
  }, [enabled]);

  useEffect(
    () => () => {
      if (press.current) {
        const { dragging } = press.current;
        clearPress(press.current);
        press.current = null;
        resetDrag(dragging);
      }
    },
    []
  );

  const release = () => {
    const held = press.current;
    press.current = null;
    if (held) {
      clearPress(held);
      onLean(0);
      if (held.dragging) {
        onEnd?.();
      }
    }
    return held;
  };

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    // A press that never became a drag gives way: if its end went elsewhere, it would stay.
    if (!enabled || press.current?.dragging === true || event.button !== 0) {
      return;
    }
    const element = event.currentTarget;
    const { height, top } = element.getBoundingClientRect();
    press.current = {
      at: event.timeStamp,
      dragging: false,
      element,
      id: event.pointerId,
      moved: 0,
      speed: 0,
      stamps: element.querySelectorAll<HTMLElement>(".swipe-stamp"),
      swing: event.clientY > top + height * 0.6 ? -1 : 1,
      x: event.clientX,
      y: event.clientY,
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const held = press.current;
    if (held?.id !== event.pointerId) {
      return;
    }
    if ((event.pointerType !== "touch" && event.buttons === 0) || !enabled) {
      release();
      return;
    }
    const element = event.currentTarget;
    const moved = event.clientX - held.x;
    if (!held.dragging) {
      if (Math.abs(moved) < TAP) {
        return;
      }
      // Not before: with the pointer captured, a button on the card would get no click.
      element.setPointerCapture(held.id);
      element.dataset.dragging = "";
      held.dragging = true;
      onStart?.();
    }
    const passed = Math.max(1, event.timeStamp - held.at);
    held.speed = held.speed * 0.5 + ((moved - held.moved) / passed) * 0.5;
    held.at = event.timeStamp;
    held.moved = moved;
    const lean = Math.max(-1, Math.min(1, moved / FAR));
    element.style.setProperty("--x", `${moved}px`);
    element.style.setProperty("--y", `${(event.clientY - held.y) * 0.4}px`);
    element.style.setProperty("--tilt", `${moved * 0.055 * held.swing}deg`);
    for (const stamp of held.stamps) {
      stamp.style.setProperty("--lean", lean.toFixed(3));
    }
    onLean(lean);
  };

  const onPointerUp = (event: PointerEvent<HTMLElement>) => {
    if (press.current?.id !== event.pointerId) {
      return;
    }
    const held = release();
    if (!enabled || held?.dragging !== true) {
      return;
    }
    const { at, moved, speed } = held;
    const thrown =
      event.timeStamp - at < 80 &&
      Math.abs(speed) > THROWN &&
      Math.sign(speed) === Math.sign(moved);
    if (thrown || Math.abs(moved) > FAR) {
      onDecide(moved > 0 ? "right" : "left");
    }
  };

  const onPointerCancel = (event: PointerEvent<HTMLElement>) => {
    if (press.current?.id === event.pointerId) {
      release();
    }
  };

  /**
   * The card's own capture, lost without the pointer being let go. Not what bubbles up from a
   * part of the card: a finger is captured by what it touched, until the drag takes it over.
   */
  const onLostPointerCapture = (event: PointerEvent<HTMLElement>) => {
    if (event.target === event.currentTarget) {
      onPointerCancel(event);
    }
  };

  return {
    onLostPointerCapture,
    onPointerCancel,
    onPointerDown,
    onPointerMove,
    onPointerUp,
  };
};
