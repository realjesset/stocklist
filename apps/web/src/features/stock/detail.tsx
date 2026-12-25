import { cn } from "cn";
import type { RefObject } from "react";

import { StockLogo } from "@/components/stock-logo";
import { Bar, Wave, over } from "@/components/waiting";
import type { Range } from "@/lib/api/queries";
import { priceOf, toneOf } from "@/lib/stocks/figures";

import type { Figures } from "./figures";
import { LargeChart } from "./large-chart";
import { ChartWait } from "./parts";
import { RANGE_NAMES } from "./view";
import type { ChartKind } from "./view";

/* One stock with room to read it. The pane and the drawer each put these together their own way. */

export const StockName = ({
  className,
  headingRef,
  id,
  name,
  symbol,
}: {
  className?: string;
  headingRef?: RefObject<HTMLHeadingElement | null>;
  id?: string;
  name: string;
  symbol: string;
}) => (
  <div className={cn("flex min-w-0 items-center gap-3 lg:gap-4", className)}>
    <StockLogo symbol={symbol} className="size-11 lg:size-14" />
    <div className="min-w-0">
      <h2
        ref={headingRef}
        id={id}
        tabIndex={-1}
        className="font-heading text-xl leading-tight font-semibold tracking-tight outline-hidden lg:text-3xl"
      >
        {symbol}
      </h2>
      <p className="truncate text-sm text-muted-foreground lg:text-base">
        {name}
      </p>
    </div>
  </div>
);

/** What it costs, and how far it went to get there. */
export const StockPrice = ({
  className,
  figures: { move, snapshot },
  range,
}: {
  className?: string;
  figures: Figures;
  range: Range;
}) => (
  <p
    className={cn(
      "flex flex-wrap items-baseline gap-x-3 gap-y-1 tabular-nums lg:gap-x-4",
      className
    )}
  >
    <span className="font-heading text-[clamp(2.25rem,12vw,3rem)] leading-none font-semibold tracking-tight xl:text-6xl">
      {snapshot === undefined ? (
        <Wave>
          <Bar late className="w-40" />
        </Wave>
      ) : (
        priceOf(snapshot)
      )}
    </span>
    {snapshot !== null && (
      <span
        className={cn("text-lg font-medium lg:text-2xl", move && toneOf(move))}
      >
        {move ? (
          move.text
        ) : (
          <Wave>
            <Bar late className="w-16" />
          </Wave>
        )}
      </span>
    )}
    <span className="text-sm text-muted-foreground max-lg:w-full lg:text-base">
      {RANGE_NAMES[range]}
    </span>
  </p>
);

/** The chart, or in the same place that it is on its way or that there is none. */
export const StockChart = ({
  className,
  figures: { bars, base, drawn, waited, waiting },
  id,
  kind,
  range,
  room,
}: {
  className?: string;
  figures: Figures;
  id?: string;
  kind: ChartKind;
  range: Range;
  room: "narrow" | "wide";
}) =>
  bars && drawn ? (
    <LargeChart
      bars={bars}
      base={base}
      id={id}
      kind={kind}
      move={drawn}
      range={range}
      room={room}
      className={cn(waited && over, className)}
    />
  ) : (
    <div className={cn("grid min-h-0 place-items-center", className)}>
      {waiting && <ChartWait className="size-8" />}
      {bars === null && (
        <p className="text-muted-foreground">No chart to show</p>
      )}
    </div>
  );

export const UnknownStock = ({ symbol }: { symbol: string }) => (
  <p className="py-10 text-muted-foreground">
    “{symbol}” is not a stock we know.
  </p>
);
