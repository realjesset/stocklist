import { useEffect, useEffectEvent, useMemo, useState } from "react";
import type { RefObject } from "react";

import type { FlowProps } from "../flow";
import { forgetPassed, pass, unpass, usePassed } from "../passed";
import { dealHand, decided, redealt, undone, withoutUnchosen } from "./hand";
import type { Way } from "./hand";

/** The cards, what was decided on them, and the keys that decide. */
export const useHand = (
  { chosen, onToggleStock, picked, sections }: FlowProps,
  {
    onMotion,
    scopeRef,
  }: {
    onMotion?: () => void;
    /** The keys decide while the focus is in here, or nowhere. */
    scopeRef: RefObject<HTMLElement | null>;
  }
) => {
  const passed = usePassed();
  // Dealt once: what is picked from it, or loaded again, does not change it.
  const [dealt, setDealt] = useState(() => dealHand(sections, picked, passed));
  const hand = useMemo(() => withoutUnchosen(dealt, chosen), [chosen, dealt]);
  /** The picks are looked over before the last card. */
  const [early, setEarly] = useState(false);
  const [picks, setPicks] = useState(0);

  const at = hand.decided.length;
  const card = hand.cards[at];
  const over = early || !card;
  const before = hand.cards[at - 1];
  const way = hand.decided.at(-1)?.way;

  const decide = (next: Way) => {
    const result = over ? null : decided(hand, next, picked);
    if (!result) {
      return;
    }
    onMotion?.();
    if (next === "left") {
      pass(result.symbol);
    } else {
      if (result.added) {
        onToggleStock(result.symbol);
      }
      if ("vibrate" in navigator) {
        navigator.vibrate(12);
      }
      setPicks(picks + 1);
    }
    setDealt(result.hand);
  };
  const undo = () => {
    // Not from the picks: the cards are out of sight there.
    const result = over ? null : undone(hand, picked);
    if (!result) {
      return;
    }
    onMotion?.();
    if (result.way === "left") {
      unpass(result.symbol);
    }
    if (result.removed) {
      onToggleStock(result.symbol);
    }
    setDealt(result.hand);
  };
  const dealAgain = () => {
    const result = redealt(hand, sections, picked, passed);
    if (result.forget) {
      forgetPassed();
    }
    setDealt(result.hand);
    setEarly(false);
  };

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const { target } = event;
    if (
      event.defaultPrevented ||
      event.repeat ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      // On another control, such as the theme switcher, the keys are that one's.
      (target !== document.body &&
        !(
          target instanceof Node && scopeRef.current?.contains(target) === true
        ))
    ) {
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      if (!over) {
        event.preventDefault();
        decide(event.key === "ArrowLeft" ? "left" : "right");
      }
    } else if (event.key === "Backspace" && !over && before) {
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
  };
};
