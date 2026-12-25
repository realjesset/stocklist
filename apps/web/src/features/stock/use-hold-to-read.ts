import { useEffect, useRef } from "react";
import type { RefObject } from "react";

import { buzz } from "@/lib/motion";

/** A finger that rests for this long reads the chart. */
const HOLD_MS = 220;
/** Moved further than this before that, it scrolls or turns the page. */
const SLOP = 8;

/**
 * Reads the chart under a pointer. A mouse or a pen reads by being there. A finger also scrolls
 * and turns pages, so it has to rest on the chart first. From there it reads, until it lets go.
 */
export const useHoldToRead = (
  areaRef: RefObject<HTMLElement | null>,
  /** Where it is across the window, or null when it is gone. The same function throughout. */
  onPoint: (x: number | null) => void
) => {
  const isReadingRef = useRef(false);

  useEffect(() => {
    const area = areaRef.current;
    const controller = new AbortController();
    const { signal } = controller;
    let timer: number | undefined;
    let start: { x: number; y: number } | undefined;

    const stop = () => {
      window.clearTimeout(timer);
      start = undefined;
      isReadingRef.current = false;
      onPoint(null);
    };
    area?.addEventListener(
      "pointerdown",
      ({ clientX, clientY, isPrimary, pointerType }) => {
        if (pointerType !== "touch" || !isPrimary) {
          return;
        }
        start = { x: clientX, y: clientY };
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          isReadingRef.current = true;
          buzz(8);
          onPoint(clientX);
        }, HOLD_MS);
      },
      { signal }
    );
    area?.addEventListener(
      "pointermove",
      ({ clientX, clientY, pointerType }) => {
        if (pointerType !== "touch" || isReadingRef.current) {
          onPoint(clientX);
        } else if (
          start &&
          Math.hypot(clientX - start.x, clientY - start.y) > SLOP
        ) {
          window.clearTimeout(timer);
        }
      },
      { signal }
    );
    for (const type of ["pointerup", "pointercancel", "pointerleave"]) {
      area?.addEventListener(type, stop, { signal });
    }
    // Resting there is not for a menu.
    area?.addEventListener(
      "contextmenu",
      (event) => {
        if (start) {
          event.preventDefault();
        }
      },
      { signal }
    );
    // While it reads, the finger moves nothing else. The drawer listens on the document, and this
    // has to come before that.
    window.addEventListener(
      "touchmove",
      (event) => {
        if (isReadingRef.current) {
          event.preventDefault();
          event.stopPropagation();
        }
      },
      { capture: true, passive: false, signal }
    );
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [areaRef, onPoint]);
};
