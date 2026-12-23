import "./buttons.css";
import { cn } from "cn";
import { memo, useId, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { flushSync } from "react-dom";

import { CategoryIcon, StockIcon } from "@/components/pixel-icon";
import type { Category, Snapshot, Stock } from "@/lib/api/queries";
import { moveOf, priceOf, toneOf } from "@/lib/stocks/figures";
import type { Prices } from "@/lib/stocks/prices";

import { Credits } from "../credits";
import { CatalogueFailed, Incomplete } from "../failed";
import type { FlowProps } from "../flow";
import { isAnyIn, orphansOf, stocksBy } from "../model";
import { fillWindow, useStaged, windowWidth } from "../staged";
import { Frame, Heading } from "./frame";
import { categoryGrid, categoryPlace, stockGrid } from "./grid";
import { Loading } from "./loading";

/** Stocks a category opens with: a whole row beside its plate on a large window. */
const FIRST = 8;
/** Of those, how many fit in whole rows on a phone and on a tablet. */
const FIRST_ON_PHONE = 5;
const FIRST_ON_TABLET = 7;

/** How many of a category's stocks this window shows before the rest is asked for. */
const firstHere = () => {
  if (window.matchMedia("(min-width: 64rem)").matches) {
    return FIRST;
  }
  return window.matchMedia("(min-width: 40rem)").matches
    ? FIRST_ON_TABLET
    : FIRST_ON_PHONE;
};

const watchWindow = (onChange: () => void) => {
  const queries = ["(min-width: 64rem)", "(min-width: 40rem)"].map((query) =>
    window.matchMedia(query)
  );
  for (const query of queries) {
    query.addEventListener("change", onChange);
  }
  return () => {
    for (const query of queries) {
      query.removeEventListener("change", onChange);
    }
  };
};

/** A square that goes down when pressed and stays down while it is on. */
const Key = ({
  checked,
  children,
  disabled = false,
  flip,
  onToggle,
}: {
  checked: boolean;
  children: ReactNode;
  disabled?: boolean;
  flip?: string;
  onToggle: () => void;
}) => (
  <label
    data-flip={flip}
    data-flip-size={flip === undefined ? undefined : ""}
    className="pb-key relative block aspect-square cursor-pointer select-none has-disabled:pointer-events-none has-disabled:opacity-50"
  >
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={onToggle}
      // As large as the key, so that the browser scrolls all of it clear of the bar below.
      className="absolute inset-0 m-0 size-full scroll-mt-4 scroll-mb-28 opacity-0"
    />
    <span className="pb-well absolute inset-0" />
    <span className="pb-cap absolute flex flex-col items-center justify-center">
      {children}
    </span>
  </label>
);

const PlainCategoryKey = ({
  category: { id, name, stocks },
  checked,
  onToggle,
}: {
  category: Category;
  checked: boolean;
  onToggle: (id: string) => void;
}) => (
  <li data-leave={checked ? undefined : ""} className={categoryPlace}>
    <Key
      checked={checked}
      // One that was chosen before can still be dropped.
      disabled={stocks === null && !checked}
      flip={`category:${id}`}
      onToggle={() => {
        onToggle(id);
      }}
    >
      <CategoryIcon id={id} className="w-[40%]" />
      <span className="mt-[7cqw] px-[5cqw] text-center font-heading text-[clamp(0.75rem,8.5cqw,1.5rem)] leading-none text-balance">
        {name}
        {stocks === null && <span className="sr-only">, not available</span>}
      </span>
    </Key>
  </li>
);

/** Drawn again only when it is pressed. */
const CategoryKey = memo(PlainCategoryKey);

const PlainStockKey = ({
  checked,
  from,
  name,
  onToggle,
  snapshot,
  symbol,
}: {
  checked: boolean;
  from?: string;
  name: string;
  onToggle: FlowProps["onToggleStock"];
  snapshot: Snapshot | null | undefined;
  symbol: string;
}) => {
  const move = moveOf(snapshot);
  return (
    <li data-from={from} className="min-w-0">
      <Key
        checked={checked}
        onToggle={() => {
          onToggle(symbol);
        }}
      >
        <StockIcon symbol={symbol} className="w-[30%]" />
        <span className="mt-[4cqw] font-heading text-[clamp(0.875rem,12cqw,1.25rem)] leading-none">
          {symbol}
        </span>
        {/* Always two lines high, so that the icons of a row stay level. */}
        <span className="mt-[2.5cqw] flex h-[2.2em] w-full items-center justify-center px-[3cqw] text-center text-[clamp(0.625rem,8cqw,0.875rem)] leading-[1.1]">
          <span className="line-clamp-2">{name}</span>
        </span>
        {snapshot && <span className="sr-only">{priceOf(snapshot)},</span>}
        {/* A small key has no room for it as well as the name. */}
        <span
          className={cn(
            "pb-move mt-[2.5cqw] text-[clamp(0.625rem,8.5cqw,0.8125rem)] leading-none tabular-nums @max-[6.5rem]:sr-only",
            toneOf(move)
          )}
        >
          {move.text}
        </span>
      </Key>
    </li>
  );
};

/** Drawn again only when it is pressed or its price changes. */
const StockKey = memo(PlainStockKey);

const Row = ({
  first,
  id,
  name,
  onToggle,
  picked,
  prices,
  stocks,
}: {
  /** How many stocks it opens with. */
  first: number;
  id?: string;
  name: string;
  onToggle: FlowProps["onToggleStock"];
  picked: readonly string[];
  prices: Prices;
  /** Null when they did not load. */
  stocks: readonly Stock[] | null;
}) => {
  const headingId = useId();
  const inRow = stocks ?? [];
  const listRef = useRef<HTMLUListElement>(null);
  // Open from the start when something picked before would be out of sight.
  const [expanded, setExpanded] = useState(() =>
    isAnyIn(inRow.slice(first), picked)
  );
  const flip = id === undefined ? undefined : `category:${id}`;
  const shown = expanded ? inRow : inRow.slice(0, first);

  // The button moves by all that comes or goes above it: the focus goes to the first of what
  // came, and the button stays in sight when they go.
  const toggle = (button: HTMLElement) => {
    flushSync(() => {
      setExpanded(!expanded);
    });
    if (expanded) {
      button.scrollIntoView({ block: "nearest" });
    } else {
      listRef.current?.querySelectorAll("input")[first]?.focus();
    }
  };

  return (
    <section aria-labelledby={headingId} className="flex flex-col">
      <ul ref={listRef} className={stockGrid}>
        <li className="min-w-0">
          <h2
            id={headingId}
            data-flip={flip}
            data-flip-size={flip === undefined ? undefined : ""}
            className={cn(
              "pb-plate flex aspect-square flex-col items-center justify-center",
              id === undefined && "pb-plate-plain"
            )}
          >
            {id !== undefined && <CategoryIcon id={id} className="w-[36%]" />}
            <span className="mt-[6cqw] px-1 text-center font-heading text-[clamp(0.75rem,10cqw,1.125rem)] leading-none text-balance">
              {name}
            </span>
          </h2>
        </li>
        {shown.map(({ name: stockName, symbol }) => (
          <StockKey
            key={symbol}
            name={stockName}
            symbol={symbol}
            snapshot={prices.get(symbol)}
            from={flip}
            checked={picked.includes(symbol)}
            onToggle={onToggle}
          />
        ))}
      </ul>
      {inRow.length === 0 && (
        <p className="pt-2 text-sm text-muted-foreground">
          {stocks
            ? "All of these are under another category you chose."
            : "Not available right now. It comes back by itself."}
        </p>
      )}
      {inRow.length > first && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={({ currentTarget }) => {
            toggle(currentTarget);
          }}
          className="min-h-11 scroll-mt-4 scroll-mb-28 self-start rounded-sm text-sm text-muted-foreground underline underline-offset-4 outline-hidden hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {expanded ? "Show fewer" : `Show all ${inRow.length}`}
        </button>
      )}
    </section>
  );
};

/** The least there is above the first row, in rem. */
const ABOVE_ROWS = 7.5;

/** The grid of `Row` in rem. The edges are the page's, and room for a scrollbar. */
const gridOf = (first: number) => {
  if (first === FIRST) {
    return { across: 9, edges: 6, gap: 0.875 };
  }
  return first === FIRST_ON_TABLET
    ? { across: 4, edges: 3, gap: 0.75 }
    : { across: 3, edges: 3, gap: 0.625 };
};

/** The least height of a row in rem: its lines of square keys, and the button for the rest. */
const heightOf = (stocks: readonly Stock[], first: number) => {
  const { across, edges, gap } = gridOf(first);
  const lines = Math.ceil((Math.min(stocks.length, first) + 1) / across);
  const key = (windowWidth() - edges - gap * (across - 1)) / across;
  return lines * (key + gap) - gap + (stocks.length > first ? 2.75 : 0);
};

/** Step two: a row of keys for each chosen category. */
const Stocks = ({
  catalogue: { prices, stocks: known },
  onToggleStock,
  picked,
  sections,
  staged,
}: Pick<
  FlowProps,
  "catalogue" | "onToggleStock" | "picked" | "sections" | "staged"
>) => {
  const orphans = stocksBy(orphansOf(picked, sections), known);
  const first = useSyncExternalStore(watchWindow, firstHere);
  const count = useStaged(
    staged,
    sections.length,
    first === FIRST ? 1 : 2,
    () =>
      fillWindow(
        sections.map(({ stocks }) => heightOf(stocks ?? [], first)),
        { above: ABOVE_ROWS }
      )
  );

  return (
    <div className="pb-board flex flex-col gap-3 pt-5 lg:gap-2 lg:pt-6">
      {sections.slice(0, count).map(({ category: { id, name }, stocks }) => (
        <Row
          // Drawn afresh when its stocks come after all: they decide how it opens.
          key={stocks ? id : `${id}:missing`}
          id={id}
          name={name}
          first={first}
          stocks={stocks}
          prices={prices}
          picked={picked}
          onToggle={onToggleStock}
        />
      ))}
      {count >= sections.length && orphans.length > 0 && (
        <Row
          name="Picked earlier"
          first={first}
          stocks={orphans}
          prices={prices}
          picked={picked}
          onToggle={onToggleStock}
        />
      )}
    </div>
  );
};

/** The keys of the step, or what stands in for them. */
const Content = ({ flow }: { flow: FlowProps }) => {
  const { catalogue, chosen, onToggleCategory, step } = flow;
  const { onRetry } = catalogue;

  if (catalogue.status === "loading") {
    return <Loading step={step} />;
  }
  if (catalogue.status === "failed") {
    return <CatalogueFailed onRetry={onRetry} />;
  }
  if (step === "stocks") {
    return <Stocks {...flow} />;
  }
  return (
    <fieldset className="pb-board min-w-0 pt-5 lg:my-auto lg:py-6">
      <legend className="sr-only">Categories</legend>
      <ul className={categoryGrid}>
        {catalogue.categories.map((category) => (
          <CategoryKey
            key={category.id}
            category={category}
            checked={chosen.has(category.id)}
            onToggle={onToggleCategory}
          />
        ))}
      </ul>
    </fieldset>
  );
};

/**
 * The pixel skin's getting started: a board of square buttons. Each category is a key, and
 * pressing it pushes it in, where it stays, lit. The chosen ones then become the plates at the
 * head of a row of their stocks, which are keys of the same kind.
 */
export const Pixel = (flow: FlowProps) => {
  const { catalogue, sections, step } = flow;
  const { onRetry } = catalogue;
  const first = step === "categories";
  const intro = first
    ? "Press as many as you like."
    : "Press the ones you want on your watchlist.";

  return (
    <Frame flow={flow}>
      <Heading
        title={first ? "What are you interested in?" : "Pick your stocks"}
        intro={
          // The first step shows no prices.
          catalogue.incomplete && !first ? (
            <Incomplete onRetry={onRetry} />
          ) : (
            intro
          )
        }
      />
      <Content flow={flow} />
      {/* On a large window it goes on the bar along the bottom, which is empty on that side. */}
      <Credits
        categories={
          first
            ? catalogue.categories
            : sections.map(({ category }) => category)
        }
        className="pt-6 lg:fixed lg:bottom-0 lg:left-10 lg:z-50 lg:grid lg:h-21 lg:max-w-1/2 lg:content-center lg:pt-0"
      />
    </Frame>
  );
};
