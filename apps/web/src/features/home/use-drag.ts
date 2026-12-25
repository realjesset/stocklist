import { useEffect, useEffectEvent, useRef } from "react";
import type { KeyboardEvent, PointerEvent, RefObject } from "react";

import { isCalm } from "@/lib/motion";

/** Less than this between press and release, in pixels, is a tap. */
const TAP = 5;
/** The middle of what it is held by stays this far inside the window, in pixels. */
const MARGIN = 28;
/** Pixels for an arrow key. */
const STEP = 32;
/** Degrees that it swings for a pixel between two moves, and at most. */
const SWING = 0.7;
const MOST = 10;
/** Held still for this long, in milliseconds, it hangs straight again. */
const STILL_MS = 90;

const WAYS: Partial<Record<string, readonly [number, number]>> = {
  ArrowDown: [0, STEP],
  ArrowLeft: [-STEP, 0],
  ArrowRight: [STEP, 0],
  ArrowUp: [0, -STEP],
};

const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high);

interface Press {
  dragged: boolean;
  id: number;
  /** Where the pointer is, less where the thing is. */
  offsetX: number;
  offsetY: number;
  startX: number;
  startY: number;
  /** Where the thing would have the middle of its handle, were it in its place. */
  x: number;
  y: number;
}

/**
 * Moves `targetRef` about by a handle, and leaves it where it is let go of. How far it is and how
 * it hangs are on it as --dx, --dy and --phone-turn, for its styles to go by. The handlers go on
 * the handle. A resized window puts it back: it could be out of reach there.
 */
export const useDrag = (
  targetRef: RefObject<HTMLElement | null>,
  { onMove, onTap }: { onMove: (y: number) => void; onTap: () => void }
) => {
  const at = useRef({ x: 0, y: 0 });
  const press = useRef<Press>(undefined);
  const straighten = useRef<number>(undefined);
  /** The click that comes after a drag is not a tap. */
  const skipClick = useRef(false);

  const put = (x: number, y: number) => {
    at.current = { x, y };
    targetRef.current?.style.setProperty("--dx", `${x}px`);
    targetRef.current?.style.setProperty("--dy", `${y}px`);
    onMove(y);
  };
  const swing = (degrees: number) => {
    targetRef.current?.style.setProperty("--phone-turn", `${degrees}deg`);
  };
  const homeOf = (handle: HTMLElement) => {
    const { height, left, top, width } = handle.getBoundingClientRect();
    return {
      x: left + width / 2 - at.current.x,
      y: top + height / 2 - at.current.y,
    };
  };
  const putInside = (x: number, y: number, home: { x: number; y: number }) => {
    put(
      clamp(x, MARGIN - home.x, window.innerWidth - MARGIN - home.x),
      clamp(y, MARGIN - home.y, window.innerHeight - MARGIN - home.y)
    );
  };

  const putBack = useEffectEvent(() => {
    put(0, 0);
  });
  useEffect(() => {
    const listener = () => {
      putBack();
    };
    window.addEventListener("resize", listener);
    return () => {
      window.removeEventListener("resize", listener);
      window.clearTimeout(straighten.current);
    };
  }, []);

  const onEnd = (event: PointerEvent) => {
    if (event.pointerId === press.current?.id) {
      skipClick.current = press.current.dragged;
      press.current = undefined;
      window.clearTimeout(straighten.current);
      swing(0);
    }
  };

  return {
    onClick: () => {
      if (!skipClick.current) {
        onTap();
      }
      skipClick.current = false;
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      const way = WAYS[event.key];
      if (way) {
        event.preventDefault();
        const { x, y } = at.current;
        putInside(x + way[0], y + way[1], homeOf(event.currentTarget));
      }
    },
    onLostPointerCapture: onEnd,
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      skipClick.current = false;
      if (press.current || event.button !== 0) {
        return;
      }
      event.currentTarget.setPointerCapture(event.pointerId);
      press.current = {
        dragged: false,
        id: event.pointerId,
        offsetX: event.clientX - at.current.x,
        offsetY: event.clientY - at.current.y,
        startX: event.clientX,
        startY: event.clientY,
        ...homeOf(event.currentTarget),
      };
    },
    onPointerMove: (event: PointerEvent) => {
      const { current } = press;
      if (event.pointerId !== current?.id) {
        return;
      }
      const { clientX, clientY } = event;
      if (
        !current.dragged &&
        Math.hypot(clientX - current.startX, clientY - current.startY) < TAP
      ) {
        return;
      }
      current.dragged = true;
      const before = at.current.x;
      putInside(clientX - current.offsetX, clientY - current.offsetY, current);
      if (!isCalm()) {
        swing(clamp((at.current.x - before) * SWING, -MOST, MOST));
        window.clearTimeout(straighten.current);
        straighten.current = window.setTimeout(() => {
          swing(0);
        }, STILL_MS);
      }
    },
  };
};
