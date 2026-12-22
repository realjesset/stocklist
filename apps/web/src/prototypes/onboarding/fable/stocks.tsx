import { cn } from "cn";
import { useId, useLayoutEffect, useRef } from "react";

import type { CollectedStock, Stock } from "../data";
import { SoloBar, Strip, toneOf } from "./bars";
import { nameClass } from "./categories";
import { alsoIn, firstFew, moveOf, priceOf, stocksText } from "./model";
import type { Section } from "./model";
import { deal } from "./motion";
import { Pick } from "./pick";

/** Lets the headings arrive before the rows come out of them. */
const AFTER_HEADINGS_MS = 240;

type Toggle = (symbol: string, source?: HTMLElement) => void;

export const symbolClass =
  "font-heading text-lg leading-tight font-semibold dither:font-normal";

const StockRow = ({
  also,
  checked,
  onToggle,
  scope,
  stock,
}: {
  /** Names of the other chosen categories it is in. */
  also?: readonly string[];
  checked: boolean;
  onToggle: Toggle;
  /** The section whose bars it comes out of. */
  scope?: string;
  stock: Stock;
}) => {
  const symbolRef = useRef<HTMLSpanElement>(null);
  const move = moveOf(stock);

  return (
    <li data-leave="" className="flex min-w-0">
      <Pick
        data-row=""
        checked={checked}
        onChange={() => {
          onToggle(stock.symbol, symbolRef.current ?? undefined);
        }}
        className="min-w-0 flex-1"
        trailing={
          <SoloBar
            move={move}
            to={scope === undefined ? undefined : `${scope}:${stock.symbol}`}
          />
        }
      >
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span ref={symbolRef} className={symbolClass}>
              {stock.symbol}
            </span>
            {also !== undefined && also.length > 0 && (
              <span className="truncate text-xs text-muted-foreground">
                also in {also.join(", ")}
              </span>
            )}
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

const headingRow =
  "flex min-h-14 items-center justify-between gap-3 border-b pb-1 dither:border-b-2";

const SectionBlock = ({
  alone,
  expanded,
  first,
  onExpand,
  onToggle,
  picked,
  section: { category, members, stocks },
}: {
  /** The only section: it takes the full width and lists in columns. */
  alone: boolean;
  expanded: boolean;
  /** How many stocks it opens with. */
  first: number;
  onExpand: (id: string) => void;
  onToggle: Toggle;
  picked: readonly string[];
  section: Section;
}) => {
  const headingId = useId();
  const ref = useRef<HTMLElement>(null);
  const dealt = useRef(0);
  const shown = expanded ? stocks : stocks.slice(0, first);
  const rest = stocks.length - shown.length;

  // Rows that were not there before come out of the heading's bars.
  useLayoutEffect(() => {
    const section = ref.current;
    if (!section || shown.length <= dealt.current) {
      return;
    }
    const rows = [...section.querySelectorAll<HTMLElement>("[data-row]")];
    deal(
      section,
      rows.slice(dealt.current),
      dealt.current === 0 ? AFTER_HEADINGS_MS : 0
    );
    dealt.current = shown.length;
  }, [shown.length]);

  return (
    <section
      ref={ref}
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
        <Strip
          flip={`strip:${category.id}`}
          scope={category.id}
          stocks={members}
          lit={new Set(shown.map(({ symbol }) => symbol))}
        />
      </div>
      {stocks.length === 0 && (
        <p data-leave="" className="py-4 text-sm text-muted-foreground">
          Its stocks are all listed under your other categories.
        </p>
      )}
      <ul
        className={cn(
          "mt-1 grid grid-cols-1 gap-0.5",
          alone && "sm:grid-cols-2 sm:gap-x-10 lg:gap-x-12"
        )}
      >
        {shown.map((stock: CollectedStock) => (
          <StockRow
            key={stock.symbol}
            stock={stock}
            scope={category.id}
            also={alsoIn(stock)}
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
            onExpand(category.id);
          }}
          className="-mx-3 mt-0.5 flex min-h-11 items-center rounded-lg px-3 pl-12 text-sm font-medium text-muted-foreground underline-offset-4 outline-hidden hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {rest} more from {category.name}
        </button>
      )}
    </section>
  );
};

/** Step two: under each chosen category, the first few of its stocks. */
export const Stocks = ({
  expanded,
  onExpand,
  onToggle,
  orphans,
  picked,
  sections,
}: {
  expanded: ReadonlySet<string>;
  onExpand: (id: string) => void;
  onToggle: Toggle;
  /** Picked from a category that is no longer chosen. Kept, and listed last. */
  orphans: readonly Stock[];
  picked: readonly string[];
  sections: readonly Section[];
}) => {
  const orphansId = useId();
  const alone = sections.length === 1 && orphans.length === 0;

  return (
    <div className="grid grid-cols-1 items-start gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] lg:gap-x-12 lg:gap-y-8">
      {sections.map((section) => (
        <SectionBlock
          key={section.category.id}
          section={section}
          alone={alone}
          first={firstFew(sections.length)}
          expanded={expanded.has(section.category.id)}
          onExpand={onExpand}
          onToggle={onToggle}
          picked={picked}
        />
      ))}
      {orphans.length > 0 && (
        <section aria-labelledby={orphansId} className="min-w-0">
          <div className={headingRow}>
            <h2 id={orphansId} className={nameClass}>
              Picked earlier
            </h2>
            <span className="text-sm text-muted-foreground">
              {stocksText(orphans.length)}
            </span>
          </div>
          <ul className="mt-1 grid grid-cols-1 gap-0.5">
            {orphans.map((stock) => (
              <StockRow
                key={stock.symbol}
                stock={stock}
                checked
                onToggle={onToggle}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
