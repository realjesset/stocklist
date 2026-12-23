import { cn } from "cn";
import { memo } from "react";

import type { Stock } from "@/lib/api/queries";

import type { Prices } from "../catalogue";
import { performanceOf, toneOf } from "../model";

/**
 * How a category did between the last close and the last trade of each stock: the average change, over a bar split between the
 * stocks that rose and the ones that fell. For large windows only.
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
  const known = performanceOf(stocks, prices);
  // One grey part, and room for the figures, until they are there.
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

  return (
    <span
      data-flip={flip}
      className="hidden w-36 shrink-0 flex-col gap-1.5 text-xs text-muted-foreground tabular-nums lg:flex"
    >
      <span className="flex items-baseline justify-between">
        Avg change
        <span
          className={cn(
            "font-heading text-lg leading-none font-semibold",
            average && toneOf(average)
          )}
        >
          {average ? average.text : "\u00A0"}
        </span>
      </span>
      <span aria-hidden="true" className="flex h-1.5 gap-0.5">
        {parts.map(({ count, fill, key }) => (
          <span
            key={key}
            className={cn("basis-0 rounded-full", fill)}
            style={{ flexGrow: count }}
          />
        ))}
      </span>
      <span className="flex justify-between">
        <span>{known ? `${up} up` : "\u00A0"}</span>
        <span>{known && `${down} down`}</span>
      </span>
    </span>
  );
};

/** Every pick draws the stocks again, and none changes this. New prices do. */
export const Performance = memo(PerformanceBar);
