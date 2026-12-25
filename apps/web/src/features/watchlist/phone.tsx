import { cn } from "cn";
import { memo, useRef } from "react";
import type { ComponentProps } from "react";

import { ChartChoice, RangeChoice } from "@/features/stock/controls";
import { Incomplete } from "@/features/stock/parts";
import { RANGE_NAMES } from "@/features/stock/view";
import { toneOf } from "@/lib/stocks/figures";
import { useEver } from "@/lib/use-ever";

import { headlineOf } from "./headline";
import type { Holdings } from "./holdings";
import type { PageProps } from "./page";
import { StockCard } from "./stock-card";
import { SwipeCard } from "./swipe/swipe-card";
import { UndoBar } from "./swipe/undo-bar";
import { useSwipeToRemove } from "./swipe/use-swipe-to-remove";

/** A place in the list. What goes in it is only drawn once it has been near the window. */
const Card = memo(
  ({
    near,
    observe,
    stale,
    ...content
  }: ComponentProps<typeof StockCard> & {
    observe: Holdings["observe"];
    /** It still shows the range from before. */
    stale: boolean;
  }) => {
    const drawn = useEver(near);

    return (
      <li
        ref={observe}
        data-row={content.symbol}
        data-stale={stale ? "" : undefined}
        className="group/row unwatch-row relative min-h-16 rounded-2xl [contain-intrinsic-size:auto_4rem] [content-visibility:auto]"
      >
        {drawn ? (
          <SwipeCard name={content.name.trim() || content.symbol}>
            <StockCard {...content} near={near} />
          </SwipeCard>
        ) : (
          content.symbol
        )}
      </li>
    );
  }
);
Card.displayName = "Card";

/** One column of cards, two on a tablet, under a bar that stays while they scroll. */
export const Phone = ({
  coverRef,
  headingRef,
  holdings: { incomplete, near, observe, onRetry, overall, stocks },
  onChoose,
  onView,
  view,
}: PageProps) => {
  const areaRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const { onUndo, returned } = useSwipeToRemove({
    areaRef,
    headingRef,
    listRef,
    stocks,
  });

  return (
    <main className="mx-auto min-h-svh w-full max-w-3xl px-4 pt-3 pb-[calc(7rem+env(safe-area-inset-bottom))]">
      {/* Only the orbit skin shows it. The classic one starts with the list. */}
      <header className="sr-only orbit:not-sr-only">
        <p className="flex gap-x-2 text-sm text-muted-foreground">
          {RANGE_NAMES["1D"]}
          {overall && (
            <span className={cn("font-medium tabular-nums", toneOf(overall))}>
              <span className="sr-only">On average </span>
              {overall.text}
            </span>
          )}
        </p>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="font-heading text-[min(1.75rem,8vw)] leading-tight font-semibold tracking-tight outline-hidden"
        >
          {headlineOf(overall)}
        </h1>
      </header>
      <div
        ref={coverRef}
        className="sticky top-[env(safe-area-inset-top)] z-10 -mx-4 bg-background px-4 py-2"
      >
        <div className="flex gap-2">
          <RangeChoice
            value={view.range}
            onChange={(next) => {
              onView({ range: next });
            }}
            className="flex-1"
          />
          <ChartChoice
            value={view.chart}
            onChange={(next) => {
              onView({ chart: next });
            }}
            className="w-21 shrink-0"
          />
        </div>
        {/* In here, so that it can be reached from anywhere in the list. */}
        {incomplete && <Incomplete onRetry={onRetry} />}
      </div>
      <div ref={areaRef} className="relative mt-1">
        <ul ref={listRef} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {stocks.map((holding) => (
            <Card
              key={holding.symbol}
              {...holding}
              kind={view.chart}
              near={near.has(holding.symbol) || returned.has(holding.symbol)}
              observe={observe}
              onChoose={onChoose}
              stale={holding.range !== view.range}
            />
          ))}
        </ul>
      </div>
      <UndoBar onUndo={onUndo} />
    </main>
  );
};
