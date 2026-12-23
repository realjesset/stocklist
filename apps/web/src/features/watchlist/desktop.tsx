import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import { useCallback } from "react";

import { buttonVariants } from "@/components/ui/button";
import { toneOf } from "@/lib/stocks/figures";

import { ChartChoice, RangeChoice } from "./controls";
import { Detail } from "./desktop/detail";
import { Facts } from "./desktop/facts";
import { Row } from "./desktop/row";
import type { PageProps } from "./page";
import { Incomplete, headlineOf } from "./parts";
import { RANGE_NAMES } from "./view";

/**
 * The watchlist on a large window: the list down the left, and beside it one stock's chart with
 * the room to read it. The chart and what changes it stay in place while the list scrolls.
 */
export const Desktop = ({
  chosen,
  headingRef,
  holdings: { incomplete, near, observe, onRetry, overall, stocks },
  onView,
  view,
}: PageProps) => {
  const large = stocks.find(({ symbol }) => symbol === chosen);
  const onChoose = useCallback(
    (stock: string) => {
      onView({ stock });
    },
    [onView]
  );
  // Dimmed while it still shows the range from before.
  const stale = cn(
    "transition-opacity duration-200 motion-reduce:transition-none",
    large?.range !== view.range && "opacity-50"
  );

  return (
    <main className="grid min-h-svh w-full grid-cols-[clamp(24rem,31vw,29rem)_minmax(0,1fr)] grid-rows-[auto_1fr]">
      <header className="pt-8 pr-3 pb-5 pl-10 max-xl:pl-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-muted-foreground">{RANGE_NAMES["1D"]}</p>
          <Link
            to="/getting-started/$step"
            params={{ step: "stocks" }}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "-my-2 h-11 px-2 text-base font-medium"
            )}
          >
            Edit
          </Link>
        </div>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="mt-1 font-heading text-4xl leading-[1.1] font-semibold tracking-tight text-balance outline-hidden dither:text-3xl dither:font-normal dither:tracking-normal"
        >
          {headlineOf(overall)}
        </h1>
        {overall && (
          <p className="mt-2 text-muted-foreground">
            <span
              className={cn(
                "mr-2 text-2xl font-medium tabular-nums",
                toneOf(overall)
              )}
            >
              {overall.text}
            </span>
            {stocks.length > 1 && "on average"}
          </p>
        )}
      </header>

      {/* Before the list, so that the keyboard reaches the range without going through every row. */}
      {/* Its last 5rem are left to what floats there: the way between pages, the theme switcher. */}
      <div className="sticky top-0 col-start-2 row-span-2 row-start-1 flex h-svh flex-col self-start border-l bg-card px-10 pt-6 pb-20 max-xl:px-6">
        {/* Over the first line of what comes after it, which is at the same height. */}
        <div className="relative z-10 flex h-14 shrink-0 items-center justify-end gap-2">
          <RangeChoice
            value={view.range}
            onChange={(next) => {
              onView({ range: next });
            }}
            className="w-88 max-xl:w-72"
          />
          <ChartChoice
            value={view.chart}
            onChange={(next) => {
              onView({ chart: next });
            }}
            className="w-21 shrink-0"
          />
        </div>
        {large && (
          <Detail
            key={large.symbol}
            holding={large}
            kind={view.chart}
            // Its first line is the one the choices are on.
            className={cn("-mt-14 flex-1", stale)}
          />
        )}
        <div className="mt-4 min-h-6 shrink-0">
          {incomplete && <Incomplete onRetry={onRetry} />}
          {large && <Facts holding={large} className={stale} />}
        </div>
      </div>

      <section
        aria-label="Your stocks"
        className="col-start-1 row-start-2 min-w-0 pr-3 pb-10 pl-7 max-xl:pl-3"
      >
        <ul className="flex flex-col gap-0.5">
          {stocks.map((holding) => (
            <Row
              key={holding.symbol}
              {...holding}
              kind={view.chart}
              chosen={holding.symbol === chosen}
              near={near.has(holding.symbol)}
              observe={observe}
              onChoose={onChoose}
              stale={holding.range !== view.range}
            />
          ))}
        </ul>
        {stocks.length === 1 && (
          <Link
            to="/getting-started/$step"
            params={{ step: "stocks" }}
            className="mt-3 ml-3 inline-block rounded-sm text-muted-foreground underline underline-offset-4 outline-hidden hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Add more stocks
          </Link>
        )}
      </section>
    </main>
  );
};
