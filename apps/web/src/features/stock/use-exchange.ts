import { useCallback, useLayoutEffect, useRef } from "react";

import { isCalm } from "@/lib/motion";

const DOWN = { duration: 200, easing: "cubic-bezier(0.4, 0, 1, 1)" };
/** As the drawer itself comes up (drawer.css). */
const UP = { duration: 400, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };
const BELOW = "translateY(100%)";

/**
 * Puts another stock in the drawer as if it were another drawer: the sheet goes down with the old
 * one and comes up with the new. The new one is drawn while the sheet is out of sight, so what
 * that takes is not seen.
 */
export const useExchange = ({
  isOpen,
  onSymbol,
  shown,
}: {
  isOpen: boolean;
  onSymbol: (symbol: string) => void;
  /** The stock on the sheet. */
  shown: string | undefined;
}) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  /** Set from when the sheet goes down until it comes up again. */
  const downRef = useRef<{ animation: Animation; to: string }>(null);
  const nowRef = useRef({ isOpen, onSymbol, shown });
  useLayoutEffect(() => {
    nowRef.current = { isOpen, onSymbol, shown };
  });

  const comeUp = useCallback(() => {
    sheetRef.current?.animate({ transform: [BELOW, "none"] }, UP);
    downRef.current?.animation.cancel();
    downRef.current = null;
  }, []);

  useLayoutEffect(() => {
    const down = downRef.current;
    if (down?.animation.playState === "finished" && down.to === shown) {
      comeUp();
    }
  }, [comeUp, shown]);

  // Closed on its way down and opened again, it has nothing left to wait for.
  useLayoutEffect(() => {
    if (isOpen) {
      downRef.current?.animation.cancel();
      downRef.current = null;
    }
  }, [isOpen]);

  const exchange = useCallback(
    (to: string) => {
      const sheet = sheetRef.current;
      const down = downRef.current;
      if (down) {
        // Another one was pressed meanwhile.
        down.to = to;
        if (down.animation.playState === "finished") {
          nowRef.current.onSymbol(to);
        }
        return;
      }
      if (to === nowRef.current.shown || !nowRef.current.isOpen) {
        return;
      }
      if (!sheet || isCalm()) {
        nowRef.current.onSymbol(to);
        return;
      }
      const animation = sheet.animate(
        { transform: BELOW },
        { ...DOWN, fill: "forwards" }
      );
      const next = { animation, to };
      downRef.current = next;
      animation.addEventListener("finish", () => {
        const now = nowRef.current;
        if (!now.isOpen || downRef.current !== next) {
          return;
        }
        if (next.to === now.shown) {
          comeUp();
        } else {
          now.onSymbol(next.to);
        }
      });
    },
    [comeUp]
  );

  return { exchange, sheetRef };
};
