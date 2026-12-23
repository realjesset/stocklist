import { cn } from "cn";
import { memo, useId, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import type { Stock } from "../data";
import type { FlowProps } from "../flow";
import {
  categoryStocks,
  firstFew,
  isAnyIn,
  moveOf,
  orphansOf,
  priceOf,
  toneOf,
} from "../model";
import type { Section } from "../model";
import { rowsIn, unfold } from "../motion";
import { fillWindow, useStaged, windowWidth } from "../staged";
import { nameClass } from "./categories";
import { Performance } from "./performance";
import { Pick } from "./pick";

export const symbolClass = "font-heading text-lg leading-tight font-semibold";

type Toggle = FlowProps["onToggleStock"];

const PlainStockRow = ({
  checked,
  onToggle,
  stock,
}: {
  checked: boolean;
  onToggle: Toggle;
  stock: Stock;
}) => {
  const symbolRef = useRef<HTMLSpanElement>(null);
  const move = moveOf(stock);

  return (
    <li data-leave="" data-row="" className="flex min-w-0">
      <Pick
        checked={checked}
        onChange={() => {
          onToggle(stock.symbol, symbolRef.current);
        }}
        className="min-w-0 flex-1"
      >
        <span className="min-w-0 flex-1">
          <span ref={symbolRef} className={cn("block w-fit", symbolClass)}>
            {stock.symbol}
          </span>
          <span className="mt-0.5 block truncate text-sm text-muted-foreground">
            {stock.name}
          </span>
        </span>
        <span className="shrink-0 text-right tabular-nums">
          <span className="block leading-tight font-medium">
            {priceOf(stock)}
          </span>
          <span className={cn("mt-0.5 block text-sm", toneOf(move))}>
            {move.text}
          </span>
        </span>
      </Pick>
    </li>
  );
};

/** Drawn again only when it is picked or dropped, not with every other stock. */
const StockRow = memo(PlainStockRow);

/**
 * Stays at the top of the window until the last of its stocks has gone by. It is as wide as the
 * fill of a picked row, which would show beside it otherwise; the line under it is not.
 */
const headingRow =
  "sticky top-0 z-10 -mx-3 flex min-h-14 items-center justify-between gap-3 bg-background px-3 pb-2 after:absolute after:inset-x-3 after:bottom-0 after:h-px after:bg-border lg:min-h-21 lg:pt-3";

const SectionBlock = ({
  alone,
  first,
  onToggle,
  picked,
  section: { category, stocks },
}: {
  /** The only section: it takes the full width and lists in columns. */
  alone: boolean;
  /** How many stocks it opens with. */
  first: number;
  onToggle: Toggle;
  picked: readonly string[];
  section: Section;
}) => {
  const headingId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  // Open from the start when something picked before would be out of sight.
  const [expanded, setExpanded] = useState(() =>
    isAnyIn(stocks.slice(first), picked)
  );
  const shown = expanded ? stocks : stocks.slice(0, first);
  const rest = stocks.length - shown.length;
  const unfolded = useRef(shown.length);

  // Rows that were not there before come out from under the heading.
  useLayoutEffect(() => {
    if (listRef.current && shown.length > unfolded.current) {
      unfold(rowsIn(listRef.current).slice(unfolded.current));
      unfolded.current = shown.length;
    }
  }, [shown.length]);

  return (
    <section
      aria-labelledby={headingId}
      className={cn("min-w-0", alone && "col-span-full")}
    >
      <div className={headingRow}>
        <h2
          id={headingId}
          data-flip={`name:${category.id}`}
          className={nameClass}
        >
          {category.name}
        </h2>
        <Performance
          flip={`performance:${category.id}`}
          stocks={categoryStocks(category)}
        />
      </div>
      {stocks.length === 0 && (
        <p data-leave="" className="py-4 text-sm text-muted-foreground">
          Everything in it is listed under your other categories.
        </p>
      )}
      <ul
        ref={listRef}
        data-unfold=""
        className={cn(
          "mt-1 grid grid-cols-1 gap-0.5",
          alone && "sm:grid-cols-2 sm:gap-x-10 lg:gap-x-12"
        )}
      >
        {shown.map((stock) => (
          <StockRow
            key={stock.symbol}
            stock={stock}
            checked={picked.includes(stock.symbol)}
            onToggle={onToggle}
          />
        ))}
      </ul>
      {rest > 0 && (
        <button
          type="button"
          data-leave=""
          onClick={() => {
            // This button goes: the focus moves on to the first of what it brought.
            flushSync(() => {
              setExpanded(true);
            });
            listRef.current?.querySelectorAll("input")[first]?.focus();
          }}
          className="-mx-3 mt-0.5 flex min-h-11 scroll-mt-24 scroll-mb-28 items-center rounded-lg px-3 pl-12 text-sm font-medium text-muted-foreground underline-offset-4 outline-hidden hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 lg:scroll-mt-32"
        >
          {rest} more from {category.name}
        </button>
      )}
    </section>
  );
};

type StocksProps = {
  [Key in "onToggleStock" | "picked" | "sections" | "staged"]: FlowProps[Key];
};

/** The least height of a section in rem: its heading, its rows, and the button for the rest. */
const heightOf = (stocks: readonly Stock[], first: number) =>
  3.5 +
  Math.min(stocks.length, first) * 3.75 +
  (stocks.length > first ? 2.75 : 0);

/** The most columns there can be: see the grid below. */
const columnsHere = () => {
  if (window.matchMedia("(min-width: 64rem)").matches) {
    // Beside the side column of 26 and the edges of 5.5: columns of at least 20, 3 apart.
    return Math.max(1, Math.floor((windowWidth() - 31.5 + 3) / 23));
  }
  return window.matchMedia("(min-width: 40rem)").matches ? 2 : 1;
};

/** Step two: under each chosen category, the first few of its stocks. */
export const Stocks = ({
  onToggleStock,
  picked,
  sections,
  staged,
}: StocksProps) => {
  const orphansId = useId();
  const orphans = orphansOf(picked, sections);
  const alone = sections.length === 1 && orphans.length === 0;
  const first = firstFew(sections.length);
  const count = useStaged(staged, sections.length, 3, () =>
    fillWindow(
      sections.map(({ stocks }) => heightOf(stocks, first)),
      { columns: columnsHere() }
    )
  );

  return (
    <div className="grid grid-cols-1 items-start gap-x-10 gap-y-6 sm:grid-cols-2 lg:-mt-3 lg:grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] lg:gap-x-12 lg:gap-y-5">
      {sections.slice(0, count).map((section) => (
        <SectionBlock
          key={section.category.id}
          section={section}
          alone={alone}
          first={first}
          onToggle={onToggleStock}
          picked={picked}
        />
      ))}
      {count >= sections.length && orphans.length > 0 && (
        <section aria-labelledby={orphansId} className="min-w-0">
          <div className={headingRow}>
            <h2 id={orphansId} className={nameClass}>
              Picked earlier
            </h2>
          </div>
          <ul className="mt-1 grid grid-cols-1 gap-0.5">
            {orphans.map((stock) => (
              <StockRow
                key={stock.symbol}
                stock={stock}
                checked
                onToggle={onToggleStock}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
