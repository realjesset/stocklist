import { cn } from "cn";

import { Bar, Wave, over } from "@/components/waiting";
import { Chart } from "@/features/stock/chart";
import { NO_CHANGE } from "@/features/stock/figures";
import type { Figures } from "@/features/stock/figures";
import { ChartWait } from "@/features/stock/parts";
import type { ChartKind } from "@/features/stock/view";
import type { Range } from "@/lib/api/queries";
import { priceOf, toneOf } from "@/lib/stocks/figures";

/* What a row has in both layouts. The space each takes is up to the layout. */

/** What still shows the range from before, once that takes longer than a moment. */
const staleInRow =
  "transition-opacity duration-200 group-data-stale/row:opacity-50 group-data-stale/row:delay-300 motion-reduce:transition-none";

export const SmallChart = ({
  className,
  figures: { bars, drawn, waited, waiting },
  kind,
  most,
  near,
  range,
}: {
  className?: string;
  figures: Figures;
  kind: ChartKind;
  /** The most candles there is room for. */
  most: number;
  /** Off the page, nothing is drawn: another range or kind of chart would redraw all of them. */
  near: boolean;
  range: Range;
}) => (
  <span className={cn("relative grid h-9 shrink-0", staleInRow, className)}>
    {near && bars && drawn && (
      <Chart
        bars={bars}
        kind={kind}
        most={most}
        move={drawn}
        range={range}
        // Out of the flow: its own proportions would make the row taller.
        className={cn("absolute inset-0 size-full", waited && over)}
      />
    )}
    {waiting && <ChartWait />}
    {bars === null && (
      <span className="place-self-center text-xs text-muted-foreground">
        No chart
      </span>
    )}
  </span>
);

export const PriceAndMove = ({
  className,
  figures: { move, snapshot },
}: {
  className?: string;
  figures: Figures;
}) => (
  <span
    className={cn(
      "grid shrink-0 text-right leading-tight tabular-nums",
      className
    )}
  >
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
      <span className={cn("text-sm", staleInRow, move && toneOf(move))}>
        {move === NO_CHANGE && (
          <>
            <span aria-hidden="true">–</span>
            <span className="sr-only">{move.text}</span>
          </>
        )}
        {move && move !== NO_CHANGE && move.text}
        {!move && (
          <Wave>
            <Bar late className="w-11" />
          </Wave>
        )}
      </span>
    )}
  </span>
);
