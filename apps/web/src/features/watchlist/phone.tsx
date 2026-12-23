import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import { memo } from "react";

import { buttonVariants } from "@/components/ui/button";
import {
  Bar,
  Wave,
  over,
  useEver,
  useWaited,
} from "@/features/getting-started/classic/waiting";
import { priceOf, toneOf } from "@/lib/stocks/figures";

import { Chart } from "./chart";
import { ChartChoice, RangeChoice } from "./controls";
import { figuresOf } from "./holdings";
import type { Holding, Holdings } from "./holdings";
import { Logo } from "./logo";
import type { PageProps } from "./page";
import { ChartWait, Incomplete, headlineOf } from "./parts";
import { RANGE_NAMES } from "./view";
import type { ChartKind } from "./view";

/** The most candles that can be told apart in a chart this small. */
const MOST_CANDLES = 14;

/** A stock in one row: what it is, a small chart of how it went, and what it costs. */
const CardContent = ({
  bars: read,
  kind,
  name,
  range,
  snapshot: asked,
  symbol,
  trade,
}: Holding & { kind: ChartKind }) => {
  const { bars, move, snapshot } = figuresOf({
    bars: read,
    range,
    snapshot: asked,
    trade,
  });
  const waiting = bars !== null && (bars === undefined || move === undefined);
  const waited = useWaited(waiting);

  return (
    <>
      <Logo symbol={symbol} className="size-10" />
      <div className="min-w-0 flex-1">
        <h2 className="font-heading leading-tight font-semibold dither:font-normal">
          {symbol}
        </h2>
        <p className="truncate text-xs text-muted-foreground">{name}</p>
      </div>
      <div className="relative grid h-9 w-18 shrink-0 max-[22.5rem]:w-12">
        {bars && move && (
          <Chart
            bars={bars}
            kind={kind}
            most={MOST_CANDLES}
            move={move}
            // Out of the flow: its own proportions would make the row taller.
            className={cn("absolute inset-0 size-full", waited && over)}
          />
        )}
        {waiting && <ChartWait />}
        {bars === null && (
          <p className="place-self-center text-xs text-muted-foreground">
            No chart
          </p>
        )}
      </div>
      <p className="grid min-w-18 shrink-0 text-right leading-tight tabular-nums">
        <span className="font-medium">
          {snapshot === undefined ? (
            <Wave>
              <Bar late className="w-16" />
            </Wave>
          ) : (
            priceOf(snapshot)
          )}
        </span>
        {snapshot !== null && (
          <span className={cn("text-sm", move && toneOf(move))}>
            {move ? (
              move.text
            ) : (
              <Wave>
                <Bar late className="w-11" />
              </Wave>
            )}
          </span>
        )}
      </p>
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
          "flex min-h-15.5 items-center gap-3 rounded-2xl border bg-card px-3 py-2.5 transition-opacity duration-200 motion-reduce:transition-none dither:rounded-lg dither:border-2",
          stale && "opacity-50"
        )}
      >
        {drawn ? <CardContent {...content} /> : content.symbol}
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
    {incomplete && <Incomplete onRetry={onRetry} />}
    <div className="sticky top-0 z-10 -mx-4 flex gap-2 bg-background px-4 py-2">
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
