import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useEffect, useId, useRef } from "react";

import { StockLogo } from "@/components/stock-logo";
import { Bar, Wave, over } from "@/components/waiting";
import { priceOf, toneOf } from "@/lib/stocks/figures";

import { ChartChoice } from "../controls";
import { Facts } from "../desktop/facts";
import { LargeChart } from "../desktop/large-chart";
import { useFigures } from "../figures";
import type { Holding } from "../holdings";
import { ChartWait } from "../parts";
import { RANGE_NAMES } from "../view";
import type { ChartKind } from "../view";

/** The stock that was pressed, with its chart: beside the scene, or over the bottom of it. */
export const Sheet = ({
  holding,
  kind,
  onClose,
  onKind,
  stale,
}: {
  holding: Holding;
  kind: ChartKind;
  onClose: () => void;
  onKind: (kind: ChartKind) => void;
  /** It still shows the range from before. */
  stale: boolean;
}) => {
  const { name, range, symbol } = holding;
  const { bars, base, drawn, move, snapshot, waited, waiting } =
    useFigures(holding);
  const heading = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // Only for a press on a stock: on the way into the page, its own heading has the focus.
    if (document.activeElement?.closest("[data-row]")) {
      headingRef.current?.focus({ preventScroll: true });
    }
  }, []);

  return (
    <section
      aria-labelledby={heading}
      className="tide-sheet fixed z-40 flex flex-col bg-card text-card-foreground"
    >
      <header className="flex items-center gap-3">
        <StockLogo symbol={symbol} className="size-12 rounded-full" />
        <div className="min-w-0 flex-1">
          <h2
            ref={headingRef}
            id={heading}
            tabIndex={-1}
            className="font-heading text-2xl leading-tight font-extrabold tracking-tight outline-hidden"
          >
            {symbol}
          </h2>
          <p className="truncate text-sm text-muted-foreground">{name}</p>
        </div>
        <ChartChoice value={kind} onChange={onKind} className="w-21 shrink-0" />
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-muted outline-hidden hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <HugeiconsIcon
            icon={Cancel01Icon}
            strokeWidth={2.5}
            className="size-5"
          />
        </button>
      </header>
      <p className="mt-3 flex flex-wrap items-baseline gap-x-3 tabular-nums lg:mt-5">
        <span className="font-heading text-4xl leading-none font-extrabold tracking-tight lg:text-5xl">
          {snapshot === undefined ? (
            <Wave>
              <Bar late className="w-40" />
            </Wave>
          ) : (
            priceOf(snapshot)
          )}
        </span>
        {move && snapshot !== null && (
          <span className={cn("text-lg font-bold", toneOf(move))}>
            {move.text}
          </span>
        )}
        <span className="text-sm text-muted-foreground">
          {RANGE_NAMES[range]}
        </span>
      </p>
      {bars && drawn ? (
        <LargeChart
          bars={bars}
          base={base}
          kind={kind}
          move={drawn}
          range={range}
          className={cn(
            "tide-chart flex-1",
            waited && over,
            stale && "opacity-50"
          )}
        />
      ) : (
        <div className="tide-chart grid flex-1 place-items-center">
          {waiting && <ChartWait className="size-8" />}
          {bars === null && (
            <p className="text-muted-foreground">No chart to show</p>
          )}
        </div>
      )}
      <Facts holding={holding} className="mt-3 max-lg:hidden" />
    </section>
  );
};
