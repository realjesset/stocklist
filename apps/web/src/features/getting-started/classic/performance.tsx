import { cn } from "cn";
import { memo } from "react";

import type { Stock } from "../data";
import { performanceOf, toneOf } from "../model";

/**
 * How a category did since the last close: the average change, over a bar split between the
 * stocks that rose and the ones that fell. For large windows only.
 */
const PerformanceBar = ({
  flip,
  stocks,
}: {
  /** The name it keeps across a step change, so that it can be carried over. */
  flip: string;
  stocks: readonly Stock[];
}) => {
  const { average, down, flat, up } = performanceOf(stocks);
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
        Avg today
        <span
          className={cn(
            "font-heading text-lg leading-none font-semibold",
            toneOf(average)
          )}
        >
          {average.text}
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
        <span>{up} up</span>
        <span>{down} down</span>
      </span>
    </span>
  );
};

/** Every pick draws the stocks again, and none changes this. */
export const Performance = memo(PerformanceBar);
