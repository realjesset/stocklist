import { cn } from "cn";
import { memo, useId, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";

import { Wave, over } from "@/components/waiting";
import type { Category, Snapshot, Stock } from "@/lib/api/queries";
import { moveOf, priceOf, toneOf } from "@/lib/stocks/figures";
import type { Prices } from "@/lib/stocks/prices";
import { useEver } from "@/lib/use-ever";

import type { FlowProps } from "../flow";
import { isAnyIn, orphansOf, stocksBy } from "../model";
import { rowsIn, unfold } from "../motion";
import { fillWindow, useStaged, windowWidth } from "../staged";
import { BlankFigures } from "./blank";
import { firstFew, sectionGrid } from "./grid";
import {
  changeClass,
  companyClass,
  figures,
  headingRow,
  moreRow,
  nameClass,
  priceClass,
  rowText,
  stockColumns,
  stockList,
  stockPick,
  symbolClass,
} from "./lines";
import { Performance } from "./performance";
import { Pick } from "./pick";

type Toggle = FlowProps["onToggleStock"];

const PlainStockRow = ({
  checked,
  name,
  onToggle,
  snapshot,
  symbol,
}: {
  checked: boolean;
  name: string;
  onToggle: Toggle;
  snapshot: Snapshot | null | undefined;
  symbol: string;
}) => {
  const symbolRef = useRef<HTMLSpanElement>(null);
  // Figures that were waited for come in over their bars.
  const waited = useEver(snapshot === undefined);
  const move = moveOf(snapshot);

  return (
    <li data-leave="" data-row="" className="flex min-w-0">
      <Pick
        checked={checked}
        onChange={() => {
          onToggle(symbol, symbolRef.current);
        }}
        className={stockPick}
      >
        <span className={rowText}>
          <span ref={symbolRef} className={cn("block w-fit", symbolClass)}>
            {symbol}
          </span>
          <span className={companyClass}>{name}</span>
        </span>
        {snapshot === undefined ? (
          <Wave className={figures}>
            <BlankFigures alone />
          </Wave>
        ) : (
          <span className={cn(figures, waited && over)}>
            <span className={priceClass}>{priceOf(snapshot)}</span>
            <span className={cn(changeClass, toneOf(move))}>{move.text}</span>
          </span>
        )}
      </Pick>
    </li>
  );
};

/** Drawn again only when it is picked or dropped, or its price changes. */
const StockRow = memo(PlainStockRow);

const SectionBlock = ({
  alone,
  category,
  expanded,
  first,
  onExpand,
  onToggle,
  picked,
  prices,
  stocks,
}: {
  /** The only section: it takes the full width and lists in columns. */
  alone: boolean;
  category: Category;
  /** Whether it lists all of its stocks. */
  expanded: boolean;
  /** How many stocks it lists until then. */
  first: number;
  onExpand: () => void;
  onToggle: Toggle;
  picked: readonly string[];
  prices: Prices;
  /** Those listed under it: some may be under another category. */
  stocks: readonly Stock[];
}) => {
  const headingId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const shown = expanded ? stocks : stocks.slice(0, first);
  const rest = stocks.length - shown.length;
  const unfolded = useRef(shown.length);
  const onButton = useRef(false);

  useLayoutEffect(() => {
    const list = listRef.current;
    const before = unfolded.current;
    unfolded.current = shown.length;
    if (!list || shown.length <= before) {
      return;
    }
    // Rows that were not there before come out from under the heading.
    unfold(rowsIn(list).slice(before));
    // With the button they were behind gone, its focus moves on to the first of them.
    if (onButton.current && rest === 0) {
      onButton.current = false;
      list.querySelectorAll("input")[before]?.focus();
    }
  }, [rest, shown.length]);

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
          prices={prices}
          stocks={category.stocks ?? stocks}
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
        className={cn(stockList, alone && stockColumns)}
      >
        {shown.map(({ name, symbol }) => (
          <StockRow
            key={symbol}
            name={name}
            symbol={symbol}
            snapshot={prices.get(symbol)}
            checked={picked.includes(symbol)}
            onToggle={onToggle}
          />
        ))}
      </ul>
      {rest > 0 && (
        <button
          type="button"
          data-leave=""
          onBlur={() => {
            onButton.current = false;
          }}
          onClick={(event) => {
            // Safari does not focus a button that is clicked, nor does every other kind of press.
            event.currentTarget.focus();
            onExpand();
          }}
          onFocus={() => {
            onButton.current = true;
          }}
          className={cn(
            moreRow,
            "scroll-mt-24 scroll-mb-28 rounded-lg text-muted-foreground underline-offset-4 outline-hidden hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 lg:scroll-mt-32"
          )}
        >
          {rest} more from {category.name}
        </button>
      )}
    </section>
  );
};

/** A chosen category whose stocks did not load. What was picked from it is listed at the end. */
const MissingSection = ({ category: { id, name } }: { category: Category }) => {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="min-w-0">
      <div className={headingRow}>
        <h2 id={headingId} data-flip={`name:${id}`} className={nameClass}>
          {name}
        </h2>
      </div>
      <p data-leave="" className="py-4 text-sm text-muted-foreground">
        Not available right now. It comes back by itself.
      </p>
    </section>
  );
};

type StocksProps = {
  [
    Key in "catalogue" | "onToggleStock" | "picked" | "sections" | "staged"
  ]: FlowProps[Key];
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

/** How many columns the grid has now. */
const useColumns = (gridRef: RefObject<HTMLElement | null>) => {
  const [columns, setColumns] = useState(columnsHere);

  // What the window allows is a guess, and a scrollbar can take a column: the grid knows.
  useLayoutEffect(() => {
    const grid = gridRef.current;
    const measure = () => {
      if (grid) {
        setColumns(
          getComputedStyle(grid).gridTemplateColumns.split(" ").length
        );
      }
    };
    const observer = new ResizeObserver(measure);
    measure();
    if (grid) {
      observer.observe(grid);
    }
    return () => {
      observer.disconnect();
    };
  }, [gridRef]);

  return columns;
};

/**
 * Which categories list all of their stocks: those side by side open together. One opens its line
 * when its button is pressed, or when a pick in it would be out of sight, and keeps doing so once
 * that pick is dropped. The others only follow, so they change with the columns.
 */
const useOpenLines = (
  sections: FlowProps["sections"],
  {
    columns,
    first,
    picked,
  }: { columns: number; first: number; picked: readonly string[] }
) => {
  const [openers, setOpeners] = useState<ReadonlySet<string>>(() => new Set());
  const hiding = sections.filter(
    ({ category, stocks }) =>
      !openers.has(category.id) && isAnyIn(stocks?.slice(first) ?? [], picked)
  );
  if (hiding.length > 0) {
    setOpeners(
      new Set([...openers, ...hiding.map(({ category }) => category.id)])
    );
  }

  const lineOf = (index: number) => Math.floor(index / columns);
  const openLines = new Set(
    sections.flatMap(({ category }, index) =>
      openers.has(category.id) ? [lineOf(index)] : []
    )
  );

  return {
    isOpen: (index: number) => openLines.has(lineOf(index)),
    open: (id: string) => {
      setOpeners((before) => new Set([...before, id]));
    },
  };
};

/** Step two: under each chosen category, the first few of its stocks. */
export const Stocks = ({
  catalogue: { prices, stocks: known },
  onToggleStock,
  picked,
  sections,
  staged,
}: StocksProps) => {
  const orphansId = useId();
  const orphans = stocksBy(orphansOf(picked, sections), known);
  const alone = sections.length === 1;
  const first = firstFew(sections.length);
  const gridRef = useRef<HTMLDivElement>(null);
  const columns = useColumns(gridRef);
  const { isOpen, open } = useOpenLines(sections, { columns, first, picked });
  const count = useStaged(staged, sections.length, 3, () =>
    fillWindow(
      sections.map(({ stocks }) => heightOf(stocks ?? [], first)),
      { columns }
    )
  );

  return (
    <div ref={gridRef} className={sectionGrid}>
      {sections.slice(0, count).map(({ category, stocks }, index) =>
        stocks ? (
          <SectionBlock
            key={category.id}
            category={category}
            stocks={stocks}
            alone={alone}
            expanded={isOpen(index)}
            first={first}
            onExpand={() => {
              open(category.id);
            }}
            onToggle={onToggleStock}
            picked={picked}
            prices={prices}
          />
        ) : (
          <MissingSection key={category.id} category={category} />
        )
      )}
      {count >= sections.length && orphans.length > 0 && (
        <section
          aria-labelledby={orphansId}
          className={cn("min-w-0", alone && "col-span-full")}
        >
          <div className={headingRow}>
            <h2 id={orphansId} className={nameClass}>
              Picked earlier
            </h2>
          </div>
          <ul className={cn(stockList, alone && stockColumns)}>
            {orphans.map(({ name, symbol }) => (
              <StockRow
                key={symbol}
                name={name}
                symbol={symbol}
                snapshot={prices.get(symbol)}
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
