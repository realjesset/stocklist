import { cn } from "cn";
import { memo } from "react";
import type { ComponentProps, KeyboardEvent } from "react";

import {
  Bar,
  Wave,
  over,
  useEver,
  useWaited,
} from "@/features/getting-started/classic/waiting";
import { priceOf, toneOf } from "@/lib/stocks/figures";

import { Chart } from "../chart";
import { figuresOf } from "../holdings";
import type { Holding, Holdings } from "../holdings";
import { Logo } from "../logo";
import { ChartWait } from "../parts";
import type { ChartKind } from "../view";

/** Up and down go to the row above or below and choose it, as in any list of choices. */
const onArrows = (event: KeyboardEvent<HTMLButtonElement>) => {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
    return;
  }
  const row = event.currentTarget.closest("li");
  const next =
    event.key === "ArrowDown"
      ? row?.nextElementSibling
      : row?.previousElementSibling;
  const button = next?.querySelector("button");
  if (button) {
    event.preventDefault();
    button.focus();
    button.click();
  }
};

const RowContent = ({
  bars: read,
  chosen,
  kind,
  name,
  onChoose,
  range,
  snapshot: asked,
  symbol,
  trade,
}: Holding & {
  chosen: boolean;
  kind: ChartKind;
  onChoose: (symbol: string) => void;
}) => {
  const { bars, move, snapshot } = figuresOf({
    bars: read,
    range,
    snapshot: asked,
    trade,
  });
  const waiting = bars !== null && (bars === undefined || move === undefined);
  const waited = useWaited(waiting);

  return (
    <button
      type="button"
      aria-pressed={chosen}
      onClick={() => {
        onChoose(symbol);
      }}
      onKeyDown={onArrows}
      className="flex min-h-16 w-full items-center gap-3 rounded-lg px-3 py-2 text-left outline-hidden transition-colors duration-150 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset aria-pressed:bg-accent motion-reduce:transition-none dark:aria-pressed:[--muted-foreground:color-mix(in_oklch,var(--foreground)_80%,transparent)] dither:rounded-xs"
    >
      <Logo symbol={symbol} className="size-10" />
      <span className="min-w-0 flex-1">
        <span className="block font-heading text-lg leading-tight font-semibold dither:font-normal">
          {symbol}
        </span>
        <span className="block truncate text-sm text-muted-foreground">
          {name}
        </span>
      </span>
      <span className="relative grid h-9 w-16 shrink-0 xl:w-24">
        {bars && move && (
          <Chart
            bars={bars}
            kind={kind}
            move={move}
            most={16}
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
      <span className="w-20 shrink-0 text-right leading-tight tabular-nums">
        <span className="block font-medium">
          {snapshot === undefined ? (
            <Wave>
              <Bar late className="w-16" />
            </Wave>
          ) : (
            priceOf(snapshot)
          )}
        </span>
        {snapshot !== null && (
          <span className={cn("block text-sm", move && toneOf(move))}>
            {move ? (
              move.text
            ) : (
              <Wave>
                <Bar late className="w-11" />
              </Wave>
            )}
          </span>
        )}
      </span>
    </button>
  );
};

/**
 * A stock in the list. Pressing it puts it on the large chart. What goes in its place is only
 * drawn once that has been near the window.
 */
export const Row = memo(
  ({
    near,
    observe,
    stale,
    ...content
  }: ComponentProps<typeof RowContent> & {
    near: boolean;
    observe: Holdings["observe"];
    /** It still shows the range from before. */
    stale: boolean;
  }) => {
    const drawn = useEver(near);

    return (
      // Rows far outside the window are not laid out until they come near: a long list stays light.
      <li
        ref={observe}
        data-row={content.symbol}
        className={cn(
          "min-h-16 transition-opacity duration-200 [contain-intrinsic-size:auto_4rem] [content-visibility:auto] motion-reduce:transition-none",
          stale && "opacity-50"
        )}
      >
        {drawn ? <RowContent {...content} /> : content.symbol}
      </li>
    );
  }
);
Row.displayName = "Row";
