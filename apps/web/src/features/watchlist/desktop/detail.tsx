import { cn } from "cn";
import { useId } from "react";

import {
  Bar,
  Wave,
  over,
  useWaited,
} from "@/features/getting-started/classic/waiting";
import { priceOf, toneOf } from "@/lib/stocks/figures";

import { figuresOf } from "../holdings";
import type { Holding } from "../holdings";
import { Logo } from "../logo";
import { ChartWait } from "../parts";
import { RANGE_NAMES } from "../view";
import type { ChartKind } from "../view";
import { baseOf } from "./facts";
import { LargeChart } from "./large-chart";

/** The chosen stock, large: what it costs, how it went, and its chart with the room it needs. */
export const Detail = ({
  className,
  holding,
  kind,
}: {
  className?: string;
  holding: Holding;
  kind: ChartKind;
}) => {
  const { name, range, symbol } = holding;
  const { bars, move, snapshot } = figuresOf(holding);
  const waiting = bars !== null && (bars === undefined || move === undefined);
  const waited = useWaited(waiting);
  const heading = useId();

  return (
    <section
      aria-labelledby={heading}
      className={cn(
        "flex min-h-0 animate-in flex-col duration-200 fade-in motion-reduce:animate-none",
        className
      )}
    >
      {/* Beside the choices of range and chart, which are as wide as what is kept free here. */}
      <div className="mr-112 flex h-14 items-center gap-4 max-xl:mr-96">
        <Logo symbol={symbol} className="size-14 dither:size-16" />
        <div className="min-w-0">
          <h2
            id={heading}
            className="font-heading text-3xl leading-tight font-semibold tracking-tight dither:text-2xl dither:font-normal dither:tracking-normal"
          >
            {symbol}
          </h2>
          <p className="truncate text-muted-foreground">{name}</p>
        </div>
      </div>
      <p className="mt-5 flex flex-wrap items-baseline gap-x-4 tabular-nums">
        <span className="font-heading text-6xl leading-none font-semibold tracking-tight dither:text-5xl dither:font-normal dither:tracking-normal">
          {snapshot === undefined ? (
            <Wave>
              <Bar late className="w-52" />
            </Wave>
          ) : (
            priceOf(snapshot)
          )}
        </span>
        {snapshot !== null && (
          <span className={cn("text-2xl font-medium", move && toneOf(move))}>
            {move ? (
              move.text
            ) : (
              <Wave>
                <Bar late className="w-20" />
              </Wave>
            )}
          </span>
        )}
        <span className="text-muted-foreground">{RANGE_NAMES[range]}</span>
      </p>
      {bars && move ? (
        <LargeChart
          bars={bars}
          base={baseOf(holding)}
          kind={kind}
          move={move}
          range={range}
          className={cn("flex-1", waited && over)}
        />
      ) : (
        <div className="grid min-h-0 flex-1 items-center">
          {waiting && <ChartWait className="size-8" />}
          {bars === null && (
            <p className="justify-self-center text-muted-foreground">
              No chart to show
            </p>
          )}
        </div>
      )}
    </section>
  );
};
