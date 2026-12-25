import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useEffect, useRef } from "react";

import { toMove, toneOf } from "@/lib/stocks/figures";

import { SampleLogo, dollars } from "./sample-logo";
import { LINE_BOX, lineOf } from "./samples";
import type { Sample, Span } from "./samples";

/** The stock that was pressed, over the bottom of the phone's screen. */
export const SampleDrawer = ({
  onClose,
  sample: { changes, joke, name, price, symbol },
  span,
}: {
  onClose: () => void;
  sample: Sample;
  span: Span;
}) => {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const move = toMove(changes[span]);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section
      aria-labelledby="sample-stock"
      className="home-drawer absolute inset-x-2 bottom-0 z-20 rounded-t-4xl bg-card px-4 pt-4 pb-6 text-card-foreground"
    >
      <div className="flex items-center gap-3">
        <SampleLogo
          joke={joke !== undefined}
          symbol={symbol}
          className="size-12"
        />
        <div className="min-w-0 flex-1">
          <h2
            ref={headingRef}
            id="sample-stock"
            tabIndex={-1}
            className="font-heading text-2xl leading-tight font-extrabold tracking-tight outline-hidden"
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
            strokeWidth={2.5}
            className="size-5"
          />
        </button>
      </div>
      <p className="mt-3 flex items-baseline gap-2.5 tabular-nums">
        <span className="font-heading text-4xl leading-none font-extrabold tracking-tight">
          {dollars.format(price)}
        </span>
        <span className={cn("text-lg font-bold", toneOf(move))}>
          {move.text}
        </span>
      </p>
      <svg
        viewBox={LINE_BOX}
        aria-hidden="true"
        className={cn("mt-4 w-full overflow-visible", toneOf(move))}
      >
        <path
          key={span}
          d={lineOf(symbol, changes[span])}
          pathLength={1}
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="home-line"
        />
      </svg>
      {joke !== undefined && <p className="mt-4 leading-snug">{joke}</p>}
    </section>
  );
};
