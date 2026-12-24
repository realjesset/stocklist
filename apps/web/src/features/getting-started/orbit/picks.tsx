import { ArrowRight01Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { Button } from "@/components/ui/button";
import { moveOf } from "@/lib/stocks/figures";

import { Incomplete } from "../failed";
import type { FlowProps } from "../flow";
import { stocksBy } from "../model";
import { usePassed } from "../passed";
import { leftIn } from "./deal";
import { Logo } from "./stock-card";

/** Picks that the button at the end shows a logo for. */
const COLLECTED = 4;

/** What was picked so far, to look over once the cards are through. */
export const Picks = ({
  flow: {
    catalogue: { incomplete, onRetry, prices, stocks },
    onToggleStock,
    picked,
  },
}: {
  flow: FlowProps;
}) => (
  <section
    aria-label="Your watchlist"
    className="absolute inset-0 flex flex-col overflow-y-auto px-4 py-4"
  >
    <div className="orbit-line m-auto w-full max-w-3xl text-center">
      <h2 className="font-heading text-4xl font-extrabold tracking-tight text-balance wrap-break-word lg:text-6xl">
        {picked.length === 0
          ? "Nothing picked yet"
          : `${picked.length} on your watchlist`}
      </h2>
      <p className="mt-2 text-muted-foreground">
        {picked.length === 0
          ? "Have another go, or leave it for later."
          : "Tap one to take it off."}
      </p>
      {/* The names and the changes below are what is missing. */}
      {incomplete && picked.length > 0 && (
        <p className="mt-2 text-sm text-muted-foreground">
          <Incomplete onRetry={onRetry} />
        </p>
      )}
      <ul className="mt-6 flex flex-wrap justify-center gap-x-3 gap-y-4">
        {stocksBy(picked, stocks).map(({ name, symbol }, index) => (
          <li key={symbol}>
            <button
              type="button"
              aria-label={`Take ${symbol}, ${name}, off`}
              title={name}
              onClick={() => {
                onToggleStock(symbol);
              }}
              style={{ animationDelay: `${Math.min(index, 14) * 35}ms` }}
              className="swipe-token group flex w-20 flex-col items-center gap-1 rounded-2xl p-1 outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="relative">
                <Logo
                  symbol={symbol}
                  className="size-16 rounded-[1.25rem] text-sm"
                />
                <span className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-(--orbit-ink) text-(--orbit-page)">
                  <HugeiconsIcon
                    icon={Cancel01Icon}
                    strokeWidth={3}
                    className="size-3.5"
                  />
                </span>
              </span>
              <span className="text-sm font-bold">{symbol}</span>
              <span className="text-xs tabular-nums">
                {moveOf(prices.get(symbol)).text}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

/** Back to the cards from the picks: to the rest of these, or to new ones. */
export const More = ({
  flow: { picked, sections },
  onDeal,
  onReturn,
}: {
  flow: FlowProps;
  onDeal: () => void;
  /** Undefined when all of the cards were decided on. */
  onReturn: (() => void) | undefined;
}) => {
  const { next, turnedDown } = leftIn(sections, picked, usePassed());
  if (!onReturn && next + turnedDown === 0) {
    return null;
  }
  const deals =
    next > 0 ? `Deal ${next} more` : `Look again at ${turnedDown} passed`;
  return (
    <button
      type="button"
      onClick={onReturn ?? onDeal}
      className="orbit-pick min-h-14 max-w-full rounded-full px-6 py-2 font-heading text-xl font-extrabold outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50 @min-[21rem]:px-8"
    >
      {onReturn ? "Keep swiping" : deals}
    </button>
  );
};

/** On to the picks, and from those out of getting started. */
export const Onward = ({
  onNext,
  over,
  picked,
}: {
  onNext: () => void;
  /** The picks are shown. */
  over: boolean;
  picked: readonly string[];
}) => (
  <div className="orbit-bar relative z-1 flex items-center px-4 pt-1 pb-4 [grid-area:bar] lg:justify-end lg:pr-10 lg:pb-5">
    <Button
      size="lg"
      onClick={onNext}
      className="h-13 rounded-full bg-(--orbit-ink) px-6 text-(--orbit-page) hover:bg-(--orbit-ink) max-lg:mr-27 max-lg:flex-1 lg:mr-24 lg:min-w-44"
    >
      {picked.length > 0 && !over && (
        <span aria-hidden="true" className="flex -space-x-2">
          {picked
            .slice(0, COLLECTED)
            .toReversed()
            .map((symbol) => (
              <Logo
                key={symbol}
                symbol={symbol}
                className="orbit-collected size-7 rounded-[0.6rem] border-2 border-(--orbit-page) text-[0.5rem]"
              />
            ))}
        </span>
      )}
      {over ? "Finish" : "Done"}
      {picked.length > 0 && !over && (
        <span className="tabular-nums">
          {picked.length}
          <span className="sr-only"> picked</span>
        </span>
      )}
      <HugeiconsIcon
        icon={ArrowRight01Icon}
        strokeWidth={2.5}
        data-icon="inline-end"
      />
    </Button>
  </div>
);
