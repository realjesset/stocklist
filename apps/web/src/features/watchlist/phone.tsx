import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import { memo } from "react";

import { StockLogo } from "@/components/stock-logo";
import { buttonVariants } from "@/components/ui/button";
import { toneOf } from "@/lib/stocks/figures";
import { useEver } from "@/lib/use-ever";

import { ChartChoice, RangeChoice } from "./controls";
import { useFigures } from "./figures";
import type { Holding, Holdings } from "./holdings";
import type { PageProps } from "./page";
import { Incomplete, headlineOf } from "./parts";
import { PriceAndMove, SmallChart } from "./row-parts";
import { RANGE_NAMES } from "./view";
import type { ChartKind } from "./view";

/** The most candles that can be told apart in a chart this small. */
const MOST_CANDLES = 14;

/**
 * How much of the window the bar with the choices covers once it is stuck: a row under it cannot
 * be seen.
 */
export const STICKY_BAR_PX = 60;

/** A stock in one row: what it is, a small chart of how it went, and what it costs. */
const CardContent = ({
  kind,
  name,
  near,
  symbol,
  ...asked
}: Holding & { kind: ChartKind; near: boolean }) => {
  const figures = useFigures({ ...asked, symbol });

  return (
    <>
      <StockLogo symbol={symbol} className="size-10" />
      <div className="min-w-0 flex-1">
        <h2 className="truncate font-heading leading-tight font-semibold dither:font-normal">
          {symbol}
        </h2>
        <p className="truncate text-xs text-muted-foreground">{name}</p>
      </div>
      <SmallChart
        figures={figures}
        kind={kind}
        most={MOST_CANDLES}
        near={near}
        className="w-18 max-[22.5rem]:w-12"
      />
      <PriceAndMove figures={figures} className="min-w-18" />
    </>
  );
};

/** A place in the list. What goes in it is only drawn once it has been near the window. */
const Card = memo(
  ({
    near,
    observe,
    stale,
    ...content
  }: Holding & {
    kind: ChartKind;
    near: boolean;
    observe: Holdings["observe"];
    /** It still shows the range from before. */
    stale: boolean;
  }) => {
    const drawn = useEver(near);

    return (
      <li
        ref={observe}
        data-row={content.symbol}
        className={cn(
          // Far outside the window, cards are not laid out: a long list stays light.
          "flex min-h-15.5 items-center gap-3 rounded-2xl border bg-card px-3 py-2.5 transition-opacity duration-200 [contain-intrinsic-size:auto_3.875rem] [content-visibility:auto] motion-reduce:transition-none dither:rounded-lg dither:border-2",
          stale && "opacity-50"
        )}
      >
        {drawn ? <CardContent {...content} near={near} /> : content.symbol}
      </li>
    );
  }
);
Card.displayName = "Card";

/** One column of cards, two on a tablet, under a bar that stays while they scroll. */
export const Phone = ({
  headingRef,
  holdings: { incomplete, near, observe, onRetry, overall, stocks },
  onView,
  view,
}: PageProps) => (
  <main className="mx-auto min-h-svh w-full max-w-3xl px-4 pt-3 pb-28">
    <header className="flex items-start justify-between gap-3">
      <div className="min-w-0">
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
          className="font-heading text-[min(1.75rem,8vw)] leading-tight font-semibold tracking-tight outline-hidden dither:text-[min(1.5rem,6vw)] dither:font-normal dither:tracking-normal"
        >
          {headlineOf(overall)}
        </h1>
      </div>
      <Link
        to="/getting-started/$step"
        params={{ step: "stocks" }}
        className={cn(
          buttonVariants({ variant: "ghost" }),
          "-mr-2 h-11 px-2 text-base font-medium"
        )}
      >
        Edit
      </Link>
    </header>
    <div className="sticky top-0 z-10 -mx-4 bg-background px-4 py-2">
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
    <ul className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
      {stocks.map((holding) => (
        <Card
          key={holding.symbol}
          {...holding}
          kind={view.chart}
          near={near.has(holding.symbol)}
          observe={observe}
          stale={holding.range !== view.range}
        />
      ))}
    </ul>
  </main>
);
