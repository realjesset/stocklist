import { useEffect, useEffectEvent, useState } from "react";

import type { FlowProps } from "../flow";
import { deal, forgetPassed, leftIn, pass, unpass } from "./deal";
import type { Way } from "./stock-card";

/** The cards, what was decided on them, and the keys that decide. */
export const useHand = (
  { onToggleStock, picked, sections }: FlowProps,
  onMotion?: () => void
) => {
  // Dealt once: what is picked from it, or loaded again, does not change it.
  const [hand, setHand] = useState(() => deal(sections, picked));
  const [ways, setWays] = useState<readonly Way[]>([]);
  /** The picks are looked over before the last card. */
  const [early, setEarly] = useState(false);
  const [picks, setPicks] = useState(0);

  const at = ways.length;
  const card = hand[at];
  const over = early || !card;
  const before = hand[at - 1];
  const way = ways.at(-1);

  const decide = (next: Way) => {
    if (over) {
      return;
    }
    onMotion?.();
    const { symbol } = card.stock;
    if (next === "left") {
      pass(symbol);
    } else {
      if (!picked.includes(symbol)) {
        onToggleStock(symbol);
      }
      if ("vibrate" in navigator) {
        navigator.vibrate(12);
      }
      setPicks(picks + 1);
    }
    setWays([...ways, next]);
  };
  const undo = () => {
    if (!before) {
      return;
    }
    onMotion?.();
    const { symbol } = before.stock;
    unpass(symbol);
    if (way === "right" && picked.includes(symbol)) {
      onToggleStock(symbol);
    }
    setWays(ways.slice(0, -1));
  };
  const dealAgain = () => {
    if (leftIn(sections, picked).next === 0) {
      forgetPassed();
    }
    setHand(deal(sections, picked));
    setWays([]);
    setEarly(false);
  };

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (
      event.defaultPrevented ||
      event.repeat ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      decide(event.key === "ArrowLeft" ? "left" : "right");
    } else if (event.key === "Backspace" && !over) {
      event.preventDefault();
      undo();
    }
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => {
      onKey(event);
    };
    window.addEventListener("keydown", listen);
    return () => {
      window.removeEventListener("keydown", listen);
    };
  }, []);

  return {
    at,
    card,
    dealAgain,
    decide,
    early,
    hand,
    last: before && way ? { card: before, way } : undefined,
    over,
    picks,
    setEarly,
    undo,
    ways,
  };
};
