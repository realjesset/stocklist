import {
  ArrowLeftDoubleIcon,
  ArrowRightDoubleIcon,
  ArrowTurnBackwardIcon,
  Cancel01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useLayoutEffect, useRef } from "react";
import type { Ref } from "react";

import type { Card } from "./deal";
import type { Way } from "./hand";
import { vars } from "./looks";

export const CRUMBS = Array.from({ length: 14 }, (_, index) => index);

/** The card before the one in front, and what became of it. */
export interface Last {
  card: Card;
  way: Way;
}

/** Takes the last answer back. */
const Undo = ({
  last: { card, way },
  onUndo,
  ref,
}: {
  last: Last;
  onUndo: () => void;
  ref?: Ref<HTMLButtonElement>;
}) => (
  <button
    ref={ref}
    type="button"
    onClick={onUndo}
    className="orbit-line flex h-12 min-w-0 items-center gap-2 rounded-full bg-muted px-4 text-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50"
  >
    <HugeiconsIcon
      icon={ArrowTurnBackwardIcon}
      strokeWidth={2.5}
      className="size-5 shrink-0"
    />
    <span className="truncate">
      <span className="font-bold">Undo</span>{" "}
      <span className="@max-[21rem]:sr-only">
        {way === "right" ? "pick on " : "pass on "}
      </span>
      {card.stock.symbol}
    </span>
  </button>
);

/** The two answers, and between them the way to take the last one back. */
export const Answers = ({
  last,
  onDecide,
  onUndo,
  picks,
}: {
  last: Last | undefined;
  onDecide: (way: Way) => void;
  onUndo: () => void;
  /** Goes up with every pick: each throws crumbs of its own. */
  picks: number;
}) => {
  const passRef = useRef<HTMLButtonElement>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  const lastSymbol = last?.card.stock.symbol;
  const prevSymbol = useRef(lastSymbol);

  // Undo is keyed by symbol so its entrance replays; keep keyboard focus across the swap.
  useLayoutEffect(() => {
    if (prevSymbol.current === lastSymbol) {
      return;
    }
    prevSymbol.current = lastSymbol;
    if (!refocus.current) {
      return;
    }
    refocus.current = false;
    (undoRef.current ?? passRef.current)?.focus();
  }, [lastSymbol]);

  return (
    <div className="swipe-answers flex w-full max-w-md items-center justify-between gap-3">
      <button
        ref={passRef}
        type="button"
        aria-label="Pass"
        onClick={() => {
          onDecide("left");
        }}
        className="swipe-no orbit-arrow grid size-16 shrink-0 place-items-center rounded-full outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <HugeiconsIcon icon={Cancel01Icon} strokeWidth={3} className="size-7" />
      </button>
      {last ? (
        <Undo
          ref={undoRef}
          key={last.card.stock.symbol}
          last={last}
          onUndo={() => {
            refocus.current = true;
            onUndo();
          }}
        />
      ) : (
        <span
          aria-hidden="true"
          className="swipe-hint flex items-center gap-2 font-heading text-lg font-bold"
        >
          <HugeiconsIcon icon={ArrowLeftDoubleIcon} strokeWidth={2.5} />
          Swipe
          <HugeiconsIcon icon={ArrowRightDoubleIcon} strokeWidth={2.5} />
        </span>
      )}
      <span className="swipe-yes relative shrink-0">
        {picks > 0 && (
          <span key={picks} aria-hidden="true" className="absolute inset-0">
            {CRUMBS.map((index) => (
              <span
                key={index}
                style={vars({ "--turn": `${index / CRUMBS.length}turn` })}
                className="swipe-crumb"
              />
            ))}
          </span>
        )}
        <button
          type="button"
          aria-label="Pick"
          onClick={() => {
            onDecide("right");
          }}
          className="orbit-pick relative grid size-16 place-items-center rounded-full outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <HugeiconsIcon icon={Tick02Icon} strokeWidth={3} className="size-8" />
        </button>
      </span>
    </div>
  );
};
