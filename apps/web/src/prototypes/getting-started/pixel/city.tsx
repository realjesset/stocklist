import { cn } from "cn";
import { useId, useState } from "react";

import { CATEGORIES } from "../data";
import type { Category, Stock } from "../data";
import type { FlowProps } from "../flow";
import { firstFew, moveOf, orphansOf, priceOf, toneOf } from "../model";
import { Frame, Heading, Symbols } from "./frame";
import { Cat, CategorySprite, Sky } from "./sprites";

/** How many windows a building opens with. The rest are behind a button. */
const windowsFor = (buildings: number) => {
  if (buildings === 1) {
    return 12;
  }
  return buildings <= 3 ? 8 : firstFew(buildings);
};

/** Windows across on a large screen. All have as many windows, so narrow ones stand taller. */
const WIDTHS = [3, 2, 4, 3, 2, 3, 4, 2, 3, 2] as const;

const Building = ({
  category: { id, name, symbols },
  checked,
  onToggle,
  width,
}: {
  category: Category;
  checked: boolean;
  onToggle: () => void;
  width: number;
}) => (
  <li
    data-leave={checked ? undefined : ""}
    data-width={width}
    className="city-plot flex min-w-0 flex-col justify-end"
  >
    <label
      data-flip={`building:${id}`}
      data-flip-size=""
      className="city-building group relative flex cursor-pointer flex-col items-center outline-hidden select-none"
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        className="peer sr-only"
      />
      <CategorySprite
        id={id}
        className="city-roof -mb-0.5 h-7 w-7 lg:h-12 lg:w-12"
      />
      <span className="city-wall flex w-full flex-col gap-1 rounded-t-md border-2 border-b-0 px-2 pt-2 pb-1 peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 lg:gap-3 lg:px-3 lg:pt-3">
        <span aria-hidden="true" className="city-windows grid gap-1 lg:gap-2">
          {symbols.map((symbol) => (
            <span key={symbol} className="city-light rounded-[1px]" />
          ))}
        </span>
        <span className="flex min-h-5 items-center justify-center text-center font-heading text-sm leading-none text-balance lg:min-h-10 lg:text-xs xl:text-base">
          {name}
        </span>
      </span>
    </label>
  </li>
);

const Window = ({
  checked,
  onToggle,
  stock,
}: {
  checked: boolean;
  onToggle: FlowProps["onToggleStock"];
  stock: Stock;
}) => {
  const move = moveOf(stock);
  return (
    <li className="flex min-w-0">
      <label className="city-window relative flex min-h-22 min-w-0 flex-1 cursor-pointer flex-col justify-between rounded-sm border-2 border-b-6 px-2 pt-1.5 pb-1 select-none active:translate-y-px has-focus-visible:ring-3 has-focus-visible:ring-ring/50 lg:min-h-26 lg:px-2.5 lg:pt-2">
        <input
          type="checkbox"
          checked={checked}
          onChange={({ currentTarget }) => {
            onToggle(
              stock.symbol,
              currentTarget.parentElement?.querySelector<HTMLElement>(
                "[data-symbol]"
              )
            );
          }}
          className="sr-only"
        />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span
            data-symbol=""
            className="w-fit font-heading text-xl leading-none"
          >
            {stock.symbol}
          </span>
          <span className="city-quiet truncate text-xs">{stock.name}</span>
        </span>
        <span className="flex items-baseline justify-between gap-1 text-xs tabular-nums">
          <span>{priceOf(stock)}</span>
          <span className={cn("city-move", toneOf(move))}>{move.text}</span>
        </span>
        <Cat className="city-cat absolute top-2 right-2 h-4 w-6" />
      </label>
    </li>
  );
};

const Facade = ({
  first,
  id,
  name,
  onToggle,
  picked,
  stocks,
}: {
  /** How many windows it opens with. */
  first: number;
  id?: string;
  name: string;
  onToggle: FlowProps["onToggleStock"];
  picked: readonly string[];
  stocks: readonly Stock[];
}) => {
  const headingId = useId();
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? stocks : stocks.slice(0, first);
  const rest = stocks.length - shown.length;

  return (
    <section
      aria-labelledby={headingId}
      data-flip={id === undefined ? undefined : `building:${id}`}
      data-flip-size=""
      className="flex min-w-0 flex-col items-center"
    >
      {id !== undefined && (
        <CategorySprite id={id} className="city-roof-lit -mb-0.5 h-12 w-12" />
      )}
      <div className="city-facade flex w-full flex-1 flex-col gap-2 rounded-t-md border-2 p-2.5 lg:gap-2.5 lg:p-3">
        <h2 id={headingId} className="text-center font-heading text-xl">
          {name}
        </h2>
        {stocks.length === 0 && (
          <p className="py-4 text-center text-sm">
            Everyone here also lives in another of your buildings.
          </p>
        )}
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2 lg:gap-2.5">
          {shown.map((stock) => (
            <Window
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
            onClick={() => {
              setExpanded(true);
            }}
            className="mt-auto min-h-11 rounded-sm text-sm underline underline-offset-4 outline-hidden focus-visible:ring-3 focus-visible:ring-current"
          >
            {rest} more windows
          </button>
        )}
      </div>
    </section>
  );
};

/**
 * Categories are the buildings of a town, and their stocks the windows. Choosing one turns its
 * lights on. The street then clears, the chosen ones come close, and each window is a stock
 * whose light can be left on.
 */
export const City = (flow: FlowProps) => {
  const { chosen, onToggleCategory, onToggleStock, picked, sections, step } =
    flow;
  const orphans = orphansOf(picked, sections);

  return (
    <Frame
      className="relative"
      flow={flow}
      tokens={<Symbols picked={picked} />}
    >
      <Sky />
      {step === "categories" ? (
        <>
          <Heading
            title="Light up your town"
            intro="Each building is a market. Turn on the ones you want to look inside."
          />
          <fieldset className="mt-auto min-w-0 pt-4">
            <legend className="sr-only">Categories</legend>
            <ul className="city-street grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-5 lg:flex lg:items-end lg:gap-3">
              {CATEGORIES.map((category, index) => (
                <Building
                  key={category.id}
                  category={category}
                  width={WIDTHS[index % WIDTHS.length] ?? 3}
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
            title="Leave the lights on"
            intro="A lit window is on your watchlist."
          />
          <div className="relative mt-4 grid flex-1 grid-cols-1 items-end gap-x-6 gap-y-5 lg:grid-cols-[repeat(auto-fit,minmax(26rem,1fr))]">
            {sections.map(({ category: { id, name }, stocks }) => (
              <Facade
                key={id}
                id={id}
                name={name}
                stocks={stocks}
                first={windowsFor(sections.length)}
                picked={picked}
                onToggle={onToggleStock}
              />
            ))}
            {orphans.length > 0 && (
              <Facade
                name="Left on earlier"
                stocks={orphans}
                first={orphans.length}
                picked={picked}
                onToggle={onToggleStock}
              />
            )}
          </div>
        </>
      )}
    </Frame>
  );
};
