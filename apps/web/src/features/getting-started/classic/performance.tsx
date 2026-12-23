import { cn } from "cn";
import { memo } from "react";

import { over } from "@/components/waiting";
import type { Stock } from "@/lib/api/queries";
import { toneOf } from "@/lib/stocks/figures";
import type { Prices } from "@/lib/stocks/prices";
import { useEver } from "@/lib/use-ever";

import { performanceOf } from "../model";
import { BlankPerformance, PERFORMANCE_LABEL } from "./blank";
import {
  averageClass,
  performanceBar,
  performanceBlock,
  performanceCounts,
  performanceTop,
} from "./lines";

/**
 * How a category did: the average change of its stocks, over a bar split between those that rose
 * and those that fell. For large windows only.
 *
 * Each change is from the last close to the stock's last trade, which can be days ago for one that
 * is rarely traded: so not "today".
 */
const PerformanceBar = ({
  flip,
  prices,
  stocks,
}: {
  /** The name it keeps across a step change, so that it can be carried over. */
  flip: string;
  prices: Prices;
  stocks: readonly Stock[];
}) => {
  // Figures that were waited for come in over their bars.
  const waiting = stocks.some(({ symbol }) => !prices.has(symbol));
  const waited = useEver(waiting);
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

  if (waiting) {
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
