import { cn } from "cn";
import { memo } from "react";
import type { ComponentProps, KeyboardEvent } from "react";

import { StockLogo } from "@/components/stock-logo";
import { useFigures } from "@/features/stock/figures";
import type { Holding } from "@/features/stock/stocks";
import { OPEN_CHART_ID, OPEN_STOCK_ID } from "@/features/stock/view";
import type { ChartKind } from "@/features/stock/view";
import { useEver } from "@/lib/use-ever";

import type { Holdings } from "./holdings";
import { PriceAndMove, SmallChart } from "./row-parts";
import { Skip } from "./skip";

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

/** The most candles that can be told apart in a chart this small. */
const MOST_CANDLES = 16;

const RowContent = ({
  chosen,
  kind,
  name,
  near,
  onChoose,
  symbol,
  ...asked
}: Holding & {
  chosen: boolean;
  kind: ChartKind;
  near: boolean;
  onChoose: (symbol: string) => void;
}) => {
  const figures = useFigures({ ...asked, symbol });

  return (
    <button
      type="button"
      aria-pressed={chosen}
      onClick={() => {
        onChoose(symbol);
      }}
      onKeyDown={onArrows}
      className="flex min-h-16 w-full items-center gap-3 rounded-lg px-3 py-2 text-left outline-hidden transition-colors duration-150 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset aria-pressed:bg-accent motion-reduce:transition-none dark:aria-pressed:[--muted-foreground:color-mix(in_oklch,var(--foreground)_80%,transparent)]"
    >
      <StockLogo symbol={symbol} className="size-10" />
      <span className="min-w-0 flex-1">
        <span className="block font-heading text-lg leading-tight font-semibold">
          {symbol}
        </span>
        <span className="block truncate text-sm text-muted-foreground">
          {name}
        </span>
      </span>
      <SmallChart
        figures={figures}
        kind={kind}
        most={MOST_CANDLES}
        near={near}
        className="w-16 xl:w-24"
      />
      <PriceAndMove figures={figures} className="min-w-20" />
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
          "relative min-h-16 transition-opacity duration-200 [contain-intrinsic-size:auto_4rem] [content-visibility:auto] motion-reduce:transition-none",
          stale && "opacity-50"
        )}
      >
        {drawn ? <RowContent {...content} near={near} /> : content.symbol}
        {drawn && content.chosen && (
          <Skip
            to={OPEN_CHART_ID}
            or={OPEN_STOCK_ID}
            className="focus-visible:absolute focus-visible:top-3 focus-visible:right-3"
          >
            Skip to the chart
          </Skip>
        )}
      </li>
    );
  }
);
Row.displayName = "Row";
