import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import { StockChart } from "@/features/stock/detail";
import { Facts } from "@/features/stock/facts";
import { useFigures } from "@/features/stock/figures";
import { RANGE_NAMES } from "@/features/stock/view";
import type { ChartKind } from "@/features/stock/view";
import { toneOf } from "@/lib/stocks/figures";

import { holdingOf, moveOf } from "./sample-holding";
import type { SampleRange } from "./sample-holding";
import { SampleLogo, dollars } from "./sample-logo";
import type { Sample } from "./samples";

/** The stock that was pressed, with its chart to read, over most of the phone's screen. */
export const ClassicDrawer = ({
  controls,
  kind,
  onClose,
  range,
  sample,
}: {
  /** The same as above the list: what is chosen here is chosen there. */
  controls: ReactNode;
  kind: ChartKind;
  onClose: () => void;
  range: SampleRange;
  sample: Sample;
}) => {
  const { joke, name, price, symbol } = sample;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const figures = useFigures(holdingOf(sample, range));
  const move = moveOf(sample, range);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    // Not modal: the rest of the page can still be used.
    <dialog
      open
      aria-labelledby="sample-stock"
      className="phone-sheet absolute inset-x-0 top-auto bottom-0 z-20 m-0 w-full max-w-none rounded-t-3xl bg-card px-5 pt-5 pb-9 text-card-foreground"
    >
      <div className="flex items-center gap-3">
        <SampleLogo
          joke={joke !== undefined}
          symbol={symbol}
          className="size-11"
        />
        <div className="min-w-0 flex-1">
          <h2
            ref={headingRef}
            id="sample-stock"
            tabIndex={-1}
            className="font-heading text-xl leading-tight font-semibold tracking-tight outline-hidden"
          >
            {symbol}
          </h2>
          <p className="truncate text-sm text-muted-foreground">{name}</p>
        </div>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-muted outline-hidden hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <HugeiconsIcon
            icon={Cancel01Icon}
            strokeWidth={2}
            className="size-5"
          />
        </button>
      </div>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 tabular-nums">
        <span className="font-heading text-4xl leading-none font-semibold tracking-tight">
          {dollars.format(price)}
        </span>
        <span className={cn("text-lg font-medium", toneOf(move))}>
          {move.text}
        </span>
        <span className="w-full text-sm text-muted-foreground">
          {RANGE_NAMES[range]}
        </span>
      </p>
      <StockChart
        figures={figures}
        kind={kind}
        range={range}
        room="narrow"
        className="h-72"
      />
      <div className="mt-4">{controls}</div>
      {joke === undefined ? (
        <Facts figures={figures} range={range} className="mt-4" />
      ) : (
        <p className="mt-4 text-pretty text-muted-foreground">{joke}</p>
      )}
    </dialog>
  );
};
