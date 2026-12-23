import { cn } from "cn";
import { memo } from "react";

import type { Prices, Stock } from "@/lib/api/queries";

import { performanceOf, toneOf } from "../model";
import {
  averageClass,
  performanceBar,
  performanceBlock,
  performanceCounts,
  performanceTop,
} from "./lines";
import {
  BlankPerformance,
  PERFORMANCE_LABEL,
  over,
  useWaited,
} from "./waiting";

/**
 * How a category did since the last close: the average change, over a bar split between the
 * stocks that rose and the ones that fell. For large windows only.
 */
const PerformanceBar = ({
  flip,
  prices,
  stocks,
}: {
  /** The name it keeps across a step change, so that it can be carried over. */
  flip: string;
  prices: Prices | undefined;
  stocks: readonly Stock[];
}) => {
  // Figures that were waited for come in over their bars.
  const waited = useWaited(prices === undefined);
  const known = performanceOf(stocks, prices);
  // One grey part, and room for the figures, when there are none.
  const { average, down, flat, up } = known ?? {
    average: null,
    down: 0,
    flat: 1,
    up: 0,
  };
  const parts = [
    { count: up, fill: "bg-chart-1", key: "up" },
    { count: flat, fill: "bg-input", key: "flat" },
    { count: down, fill: "bg-destructive", key: "down" },
  ].filter(({ count }) => count > 0);

  if (prices === undefined) {
    return (
      <span data-flip={flip} className={performanceBlock}>
        <BlankPerformance alone />
      </span>
    );
  }
  const arriving = waited && over;

  return (
    <span data-flip={flip} className={performanceBlock}>
      <span className={performanceTop}>
        {PERFORMANCE_LABEL}
        <span
          className={cn(averageClass, arriving, average && toneOf(average))}
        >
          {average ? average.text : "\u00A0"}
        </span>
      </span>
      <span aria-hidden="true" className={cn(performanceBar, arriving)}>
        {parts.map(({ count, fill, key }) => (
          <span
            key={key}
            className={cn("basis-0 rounded-full", fill)}
            style={{ flexGrow: count }}
          />
        ))}
      </span>
      <span className={cn(performanceCounts, arriving)}>
        <span>{known ? `${up} up` : "\u00A0"}</span>
        <span>{known && `${down} down`}</span>
      </span>
    </span>
  );
};

/** Every pick draws the stocks again, and none changes this. New prices do. */
export const Performance = memo(PerformanceBar);
