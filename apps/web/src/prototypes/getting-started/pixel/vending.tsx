import { useId, useState } from "react";

import { CATEGORIES } from "../data";
import type { Category, Stock } from "../data";
import type { FlowProps } from "../flow";
import { firstFew, moveOf, orphansOf, priceOf } from "../model";
import { Frame, Heading } from "./frame";
import { CategorySprite, Coil } from "./sprites";

const SHAPES = ["can", "box", "bag"] as const;
const SHELVES = "ABCDEFGHIJK";

/** Always the same packet for the same symbol, and a mix of them on a shelf. */
const shapeOf = (symbol: string) => {
  let sum = 0;
  for (const letter of symbol) {
    sum += letter.codePointAt(0) ?? 0;
  }
  return SHAPES[sum % SHAPES.length];
};

const codeOf = (shelf: number, place: number) =>
  `${SHELVES[shelf % SHELVES.length]}${place + 1}`;

/** The machine's display: one line of light on dark, whatever the mode. */
const Display = ({ children }: { children: string }) => (
  <output className="vend-display flex min-h-11 items-center rounded-sm border-2 px-3 font-heading text-base leading-tight lg:min-h-12 lg:text-xl">
    <span className="min-w-0 truncate">{children}</span>
  </output>
);

const CategoryBox = ({
  category: { id, name },
  checked,
  code,
  onToggle,
}: {
  category: Category;
  checked: boolean;
  code: string;
  onToggle: () => void;
}) => (
  <li
    data-leave={checked ? undefined : ""}
    className="vend-slot flex min-w-0 flex-col"
  >
    <label className="group flex min-w-0 flex-1 cursor-pointer flex-col justify-end select-none">
      <input
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        className="peer sr-only"
      />
      <span
        data-flip={`box:${id}`}
        data-flip-size=""
        className="vend-box mx-1 flex flex-1 flex-col items-center justify-center gap-2 rounded-t-sm border-2 border-b-0 px-1 py-2.5 text-center peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 lg:mx-3 lg:gap-4 lg:py-5"
      >
        <CategorySprite id={id} className="h-8 w-8 lg:h-16 lg:w-16" />
        <span className="font-heading text-sm leading-none text-balance lg:text-base xl:text-lg">
          {name}
        </span>
      </span>
      <span className="vend-ledge flex h-7 items-center justify-between px-2 text-xs">
        {code}
        <span className="flex items-center gap-1.5">
          <span className="opacity-0 group-has-checked:opacity-100">On</span>
          <span
            aria-hidden="true"
            className="vend-led size-2.5 rounded-[1px]"
          />
        </span>
      </span>
    </label>
  </li>
);

const Packet = ({
  checked,
  code,
  from,
  onToggle,
  stock,
}: {
  checked: boolean;
  code: string;
  /** The category's box that it comes out of. */
  from?: string;
  onToggle: (source: HTMLElement | null) => void;
  stock: Stock;
}) => {
  const move = moveOf(stock);
  return (
    <li className="vend-slot flex min-w-0 flex-col">
      <label className="group flex min-w-0 flex-1 cursor-pointer flex-col justify-end select-none">
        <input
          type="checkbox"
          checked={checked}
          onChange={({ currentTarget }) => {
            onToggle(
              currentTarget.parentElement?.querySelector<HTMLElement>(
                "[data-packet]"
              ) ?? null
            );
          }}
          className="peer sr-only"
        />
        <span className="relative mx-1.5 mt-2 block h-18 rounded-t-sm peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 lg:mx-3 lg:h-auto lg:min-h-24 lg:flex-1">
          <span className="absolute inset-0 flex flex-col items-center justify-end gap-2 pb-2 text-xs text-muted-foreground opacity-0 group-has-checked:opacity-100">
            In tray
            <Coil className="h-3 w-14" />
          </span>
          <span
            data-packet=""
            data-from={from}
            data-shape={shapeOf(stock.symbol)}
            className="vend-packet absolute inset-0 flex min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-center group-has-checked:invisible"
          >
            <span className="font-heading text-lg leading-none lg:text-2xl">
              {stock.symbol}
            </span>
            <span className="w-full truncate text-[0.6875rem] leading-tight lg:text-xs">
              {stock.name}
            </span>
            <span className="mt-2 text-sm tabular-nums max-lg:hidden">
              {move.text}
            </span>
          </span>
        </span>
        <span className="vend-ledge flex h-7 items-center justify-between gap-1 px-1.5 text-xs tabular-nums lg:px-3">
          <span className="max-[24rem]:sr-only">{code}</span>
          <span>{priceOf(stock)}</span>
        </span>
        <span className="sr-only lg:hidden">{move.text} today</span>
      </label>
    </li>
  );
};

const Shelf = ({
  first,
  id,
  index,
  name,
  onToggle,
  picked,
  stocks,
}: {
  /** How many packets it opens with. */
  first: number;
  id?: string;
  index: number;
  name: string;
  onToggle: (stock: Stock, source: HTMLElement | null) => void;
  picked: readonly string[];
  stocks: readonly Stock[];
}) => {
  const headingId = useId();
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? stocks : stocks.slice(0, first);
  const rest = stocks.length - shown.length;

  return (
    <section aria-labelledby={headingId} className="lg:flex lg:flex-1">
      <div
        data-flip={id === undefined ? undefined : `box:${id}`}
        data-flip-size=""
        className="vend-label flex min-h-11 items-center gap-2.5 px-3 lg:w-40 lg:shrink-0 lg:flex-col lg:justify-center lg:gap-3 lg:px-2 lg:text-center"
      >
        {id !== undefined && (
          <CategorySprite id={id} className="h-6 w-6 lg:h-10 lg:w-10" />
        )}
        <h2 id={headingId} className="font-heading text-lg leading-none">
          {name}
        </h2>
        {rest > 0 && (
          <button
            type="button"
            onClick={() => {
              setExpanded(true);
            }}
            className="min-h-11 rounded-sm px-1 text-xs underline underline-offset-4 outline-hidden focus-visible:ring-3 focus-visible:ring-current max-lg:ml-auto"
          >
            {rest} more
            <span className="sr-only"> from {name}</span>
          </button>
        )}
      </div>
      {stocks.length === 0 ? (
        <p className="flex-1 p-4 text-sm text-muted-foreground">
          All of these are on your other shelves.
        </p>
      ) : (
        <ul className="grid min-w-0 flex-1 auto-rows-fr grid-cols-3 sm:grid-cols-4 lg:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))]">
          {shown.map((stock, place) => (
            <Packet
              key={stock.symbol}
              stock={stock}
              code={codeOf(index, place)}
              from={id === undefined ? undefined : `box:${id}`}
              checked={picked.includes(stock.symbol)}
              onToggle={(source) => {
                onToggle(stock, source);
              }}
            />
          ))}
        </ul>
      )}
    </section>
  );
};

/** The picks as they lie in the tray. */
const Tray = ({ picked }: { picked: readonly string[] }) => (
  <span className="flex gap-1.5">
    {picked.map((symbol) => (
      <span
        key={symbol}
        data-token={symbol}
        data-shape={shapeOf(symbol)}
        className="vend-packet grid h-7 place-items-center px-2 font-heading text-sm leading-none"
      >
        {symbol}
      </span>
    ))}
  </span>
);

/**
 * A vending machine. The categories are what to stock it with; chosen, each fills a shelf with
 * its stocks, priced at what they trade for. Picking one drops it into the tray.
 */
export const Vending = (flow: FlowProps) => {
  const { chosen, onToggleCategory, onToggleStock, picked, sections, step } =
    flow;
  const [message, setMessage] = useState<string>();
  const orphans = orphansOf(picked, sections);
  const first = step === "categories";

  const pick = (stock: Stock, source: HTMLElement | null) => {
    const returned = picked.includes(stock.symbol);
    setMessage(
      returned
        ? `${stock.symbol} back on the shelf`
        : `${stock.symbol} ${moveOf(stock).text} ${stock.name}`
    );
    onToggleStock(stock.symbol, source, "drop");
  };

  return (
    <Frame flow={flow} tokens={<Tray picked={picked} />}>
      <div className="flex flex-1 flex-col gap-4 lg:grid lg:grid-cols-[19rem_minmax(0,1fr)] lg:gap-10">
        <div className="flex flex-col gap-3 lg:sticky lg:top-6 lg:gap-6 lg:self-start">
          <Heading
            title={first ? "Stock the machine" : "Help yourself"}
            intro={
              first
                ? "Choose what goes on the shelves."
                : "The price tags are real. What drops into the tray is your watchlist."
            }
          />
          <Display key={step}>
            {first
              ? `${chosen.size} of ${CATEGORIES.length} shelves`
              : (message ?? "Make a selection")}
          </Display>
        </div>
        <div className="vend-machine flex min-w-0 flex-col rounded-lg border-2 p-2 max-lg:-mx-2 lg:p-4">
          <div className="vend-glass flex flex-1 flex-col overflow-hidden rounded-sm border-2">
            {first ? (
              <fieldset className="flex min-w-0 flex-1 flex-col">
                <legend className="sr-only">Categories</legend>
                <ul className="grid flex-1 auto-rows-fr grid-cols-2 sm:grid-cols-5">
                  {CATEGORIES.map((category, index) => (
                    <CategoryBox
                      key={category.id}
                      category={category}
                      code={String(index + 1).padStart(2, "0")}
                      checked={chosen.has(category.id)}
                      onToggle={() => {
                        onToggleCategory(category.id);
                      }}
                    />
                  ))}
                </ul>
              </fieldset>
            ) : (
              <>
                {sections.map(({ category: { id, name }, stocks }, index) => (
                  <Shelf
                    key={id}
                    id={id}
                    index={index}
                    name={name}
                    stocks={stocks}
                    first={
                      sections.length === 1 ? 12 : firstFew(sections.length) + 2
                    }
                    picked={picked}
                    onToggle={pick}
                  />
                ))}
                {orphans.length > 0 && (
                  <Shelf
                    index={sections.length}
                    name="From earlier"
                    stocks={orphans}
                    first={orphans.length}
                    picked={picked}
                    onToggle={pick}
                  />
                )}
              </>
            )}
          </div>
          <div
            aria-hidden="true"
            className="vend-flap mx-auto mt-2 h-4 w-2/3 rounded-sm border-2 lg:mt-4 lg:h-8"
          />
        </div>
      </div>
    </Frame>
  );
};
