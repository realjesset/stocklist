import "./buttons.css";
import { cn } from "cn";
import { memo, useId, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { flushSync } from "react-dom";

import { CATEGORIES } from "../data";
import type { Category, Stock } from "../data";
import type { FlowProps } from "../flow";
import { isAnyIn, moveOf, orphansOf, priceOf, toneOf } from "../model";
import { fillWindow, useStaged, windowWidth } from "../staged";
import { Frame, Heading } from "./frame";
import { CategoryIcon, StockIcon } from "./icon";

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
  flip,
  onToggle,
}: {
  checked: boolean;
  children: ReactNode;
  flip?: string;
  onToggle: () => void;
}) => (
  <label
    data-flip={flip}
    data-flip-size={flip === undefined ? undefined : ""}
    className="pb-key relative block aspect-square cursor-pointer select-none"
  >
    <input
      type="checkbox"
      checked={checked}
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

const CategoryKey = ({
  category: { id, name },
  checked,
  onToggle,
}: {
  category: Category;
  checked: boolean;
  onToggle: () => void;
}) => (
  <li
    data-leave={checked ? undefined : ""}
    className="col-span-2 min-w-0 last:col-start-3 max-[22.4rem]:col-span-3 max-[22.4rem]:last:col-start-auto sm:col-span-1 sm:last:col-start-auto"
  >
    <Key checked={checked} flip={`category:${id}`} onToggle={onToggle}>
      <CategoryIcon id={id} className="w-[40%]" />
      <span className="mt-[7cqw] px-[5cqw] text-center font-heading text-[clamp(0.75rem,8.5cqw,1.5rem)] leading-none text-balance">
        {name}
      </span>
    </Key>
  </li>
);

const PlainStockKey = ({
  checked,
  from,
  onToggle,
  stock,
}: {
  checked: boolean;
  from?: string;
  onToggle: FlowProps["onToggleStock"];
  stock: Stock;
}) => {
  const move = moveOf(stock);
  return (
    <li data-from={from} className="min-w-0">
      <Key
        checked={checked}
        onToggle={() => {
          onToggle(stock.symbol);
        }}
      >
        <StockIcon symbol={stock.symbol} className="w-[30%]" />
        <span className="mt-[4cqw] font-heading text-[clamp(0.875rem,12cqw,1.25rem)] leading-none">
          {stock.symbol}
        </span>
        {/* Always two lines high, so that the icons of a row stay level. */}
        <span className="mt-[2.5cqw] flex h-[2.2em] w-full items-center justify-center px-[3cqw] text-center text-[clamp(0.625rem,8cqw,0.875rem)] leading-[1.1]">
          <span className="line-clamp-2">{stock.name}</span>
        </span>
        <span className="sr-only">{priceOf(stock)},</span>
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

/** Drawn again only when it is pressed, not with every other stock. */
const StockKey = memo(PlainStockKey);

const Row = ({
  first,
  id,
  name,
  onToggle,
  picked,
  stocks,
}: {
  /** How many stocks it opens with. */
  first: number;
  id?: string;
  name: string;
  onToggle: FlowProps["onToggleStock"];
  picked: readonly string[];
  stocks: readonly Stock[];
}) => {
  const headingId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  // Open from the start when something picked before would be out of sight.
  const [expanded, setExpanded] = useState(() =>
    isAnyIn(stocks.slice(first), picked)
  );
  const flip = id === undefined ? undefined : `category:${id}`;
  const shown = expanded ? stocks : stocks.slice(0, first);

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
      <ul
        ref={listRef}
        className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 lg:grid-cols-9 lg:gap-3.5"
      >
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
        {shown.map((stock) => (
          <StockKey
            key={stock.symbol}
            stock={stock}
            from={flip}
            checked={picked.includes(stock.symbol)}
            onToggle={onToggle}
          />
        ))}
      </ul>
      {stocks.length === 0 && (
        <p className="pt-2 text-sm text-muted-foreground">
          All of these are under another category you chose.
        </p>
      )}
      {stocks.length > first && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={({ currentTarget }) => {
            toggle(currentTarget);
          }}
          className="min-h-11 scroll-mt-4 scroll-mb-28 self-start rounded-sm text-sm text-muted-foreground underline underline-offset-4 outline-hidden hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {expanded ? "Show fewer" : `Show all ${stocks.length}`}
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
  onToggleStock,
  picked,
  sections,
  staged,
}: Pick<FlowProps, "onToggleStock" | "picked" | "sections" | "staged">) => {
  const orphans = orphansOf(picked, sections);
  const first = useSyncExternalStore(watchWindow, firstHere);
  const count = useStaged(
    staged,
    sections.length,
    first === FIRST ? 1 : 2,
    () =>
      fillWindow(
        sections.map(({ stocks }) => heightOf(stocks, first)),
        { above: ABOVE_ROWS }
      )
  );

  return (
    <div className="pb-board flex flex-col gap-3 pt-5 lg:gap-2 lg:pt-6">
      {sections.slice(0, count).map(({ category: { id, name }, stocks }) => (
        <Row
          key={id}
          id={id}
          name={name}
          first={first}
          stocks={stocks}
          picked={picked}
          onToggle={onToggleStock}
        />
      ))}
      {count >= sections.length && orphans.length > 0 && (
        <Row
          name="Picked earlier"
          first={first}
          stocks={orphans}
          picked={picked}
          onToggle={onToggleStock}
        />
      )}
    </div>
  );
};

/**
 * The pixel skin's getting started: a board of square buttons. Each category is a key, and
 * pressing it pushes it in, where it stays, lit. The chosen ones then become the plates at the
 * head of a row of their stocks, which are keys of the same kind.
 */
export const Pixel = (flow: FlowProps) => {
  const {
    chosen,
    onToggleCategory,
    onToggleStock,
    picked,
    sections,
    staged,
    step,
  } = flow;

  return (
    <Frame flow={flow}>
      {step === "categories" ? (
        <>
          <Heading
            title="What are you interested in?"
            intro="Press as many as you like."
          />
          <fieldset className="pb-board min-w-0 pt-5 lg:my-auto lg:py-6">
            <legend className="sr-only">Categories</legend>
            <ul className="pb-categories mx-auto grid w-full grid-cols-6 gap-2.5 sm:grid-cols-5 sm:gap-4 lg:gap-6">
              {CATEGORIES.map((category) => (
                <CategoryKey
                  key={category.id}
                  category={category}
                  checked={chosen.has(category.id)}
                  onToggle={() => {
                    onToggleCategory(category.id);
                  }}
                />
              ))}
            </ul>
          </fieldset>
        </>
      ) : (
        <>
          <Heading
            title="Pick your stocks"
            intro="Press the ones you want on your watchlist."
          />
          <Stocks
            onToggleStock={onToggleStock}
            picked={picked}
            sections={sections}
            staged={staged}
          />
        </>
      )}
    </Frame>
  );
};
