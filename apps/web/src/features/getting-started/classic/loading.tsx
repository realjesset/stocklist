import { cn } from "cn";
import { useLayoutEffect, useRef } from "react";
import type { ReactNode, RefObject } from "react";

import { Bar, Wave } from "@/components/waiting";
import { useWatchlist } from "@/lib/watchlist/store";

import type { Step } from "../flow";
import { BlankFigures, BlankPerformance } from "./blank";
import { categoryGrid, firstFew, sectionGrid } from "./grid";
import {
  categoryPick,
  companyClass,
  figures,
  headingRow,
  insideClass,
  moreRow,
  nameClass,
  performanceBlock,
  pickBox,
  pickRow,
  rowText,
  stockColumns,
  stockList,
  stockPick,
  symbolClass,
} from "./lines";

const CATEGORIES = 10;

/** Of different lengths, as names are: a page of equal bars looks ruled. */
const NAMES = ["w-12", "w-28", "w-20", "w-36", "w-24", "w-32", "w-16"];
const INSIDE = ["w-44", "w-40", "w-48", "w-36"];
const SYMBOLS = ["w-12", "w-14", "w-10", "w-13"];
const COMPANIES = ["w-36", "w-24", "w-44", "w-28", "w-32"];

const widthAt = (widths: readonly string[], at: number) =>
  widths[at % widths.length];

const blanks = (count: number) => Array.from({ length: count }, (_, at) => at);

const BlankRow = ({
  children,
  className,
}: {
  children: ReactNode;
  className: string;
}) => (
  <li className="flex min-w-0">
    <Wave className={cn(pickRow, className)}>
      <span className={cn(pickBox, "border-(--waiting)")} />
      {children}
    </Wave>
  </li>
);

const BlankCategory = ({ at }: { at: number }) => (
  <BlankRow className={categoryPick}>
    <span className={rowText}>
      <span className={cn("block", nameClass)}>
        <Bar className={widthAt(NAMES, at)} />
      </span>
      <span className={insideClass}>
        <Bar className={widthAt(INSIDE, at)} />
      </span>
    </span>
    <span className={performanceBlock}>
      <BlankPerformance />
    </span>
  </BlankRow>
);

const BlankStock = ({ at }: { at: number }) => (
  <BlankRow className={stockPick}>
    <span className={rowText}>
      <span className={cn("block", symbolClass)}>
        <Bar className={widthAt(SYMBOLS, at)} />
      </span>
      <span className={companyClass}>
        <Bar className={widthAt(COMPANIES, at)} />
      </span>
    </span>
    <span className={figures}>
      <BlankFigures />
    </span>
  </BlankRow>
);

/** A chosen category: its heading, the stocks it opens with, and the way to the rest. */
const BlankSection = ({
  alone,
  at,
  rows,
}: {
  alone: boolean;
  at: number;
  rows: number;
}) => (
  <div className={cn("min-w-0", alone && "col-span-full")}>
    <Wave className={headingRow}>
      <span className={nameClass}>
        <Bar className={widthAt(NAMES, at + 1)} />
      </span>
      <span className={performanceBlock}>
        <BlankPerformance />
      </span>
    </Wave>
    <ul className={cn(stockList, alone && stockColumns)}>
      {blanks(rows).map((row) => (
        <BlankStock key={row} at={at + row} />
      ))}
    </ul>
    <Wave className={moreRow}>
      <Bar className="w-36" />
    </Wave>
  </div>
);

/** On the page's clock: when a skeleton began to show, and when the last one was taken away. */
let since = 0;
let leftAt = -1;

/**
 * Where the rows will be, with their places and sizes. It is only seen when they take longer
 * than a moment. The route shows one while the page's code loads, and the page another while
 * its data does: the second goes on where the first is, and only that one says so.
 */
export const Loading = ({
  className,
  ref,
  silent = false,
  step,
}: {
  className?: string;
  ref?: RefObject<HTMLDivElement | null>;
  /** Without the word for a screen reader, which is to hear it once. */
  silent?: boolean;
  step: Step;
}) => {
  const chosen = useWatchlist().categories.length;
  const ownRef = useRef<HTMLDivElement>(null);
  const rootRef = ref ?? ownRef;

  useLayoutEffect(() => {
    const now = Number(document.timeline.currentTime);
    // One taken away and one put there in the same frame: it is still the first that shows.
    if (now !== leftAt) {
      since = now;
    }
    for (const fade of rootRef.current?.getAnimations() ?? []) {
      fade.startTime = since;
    }
    return () => {
      leftAt = Number(document.timeline.currentTime);
    };
  }, [rootRef]);

  return (
    <div ref={rootRef} className={cn("waiting-late", className)}>
      {!silent && <output className="sr-only">Loading</output>}
      {step === "categories" ? (
        <ul aria-hidden="true" className={categoryGrid}>
          {blanks(CATEGORIES).map((at) => (
            <BlankCategory key={at} at={at} />
          ))}
        </ul>
      ) : (
        <div aria-hidden="true" className={sectionGrid}>
          {blanks(chosen).map((at) => (
            <BlankSection
              key={at}
              alone={chosen === 1}
              at={at}
              rows={firstFew(chosen)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
