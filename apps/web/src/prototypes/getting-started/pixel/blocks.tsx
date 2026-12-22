import { cn } from "cn";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";

import { CATEGORIES, collect } from "../data";
import type { Category, CollectedStock } from "../data";
import type { FlowProps } from "../flow";
import { moveOf, stocksBy, toneOf } from "../model";
import { fall, settle, snapshot } from "../motion";
import { Frame, Heading, Symbols } from "./frame";
import { CategorySprite, PixelTick } from "./sprites";

/** How many new blocks fall at a time: six rows on a phone, three on a large window. */
const WAVE = 18;

/** Plays what `change` does to the well: blocks above a gap sink, and new ones fall in. */
const play = (well: HTMLElement | null, change: () => void) => {
  if (!well) {
    change();
    return;
  }
  const before = snapshot(well);
  flushSync(change);
  settle(well, before);
  fall(
    well,
    [...well.querySelectorAll<HTMLElement>("[data-flip]")].filter(
      ({ dataset }) => !before.has(dataset.flip ?? "")
    )
  );
};

const wellClass =
  "block-well flex flex-1 flex-col justify-end rounded-t-md border-2 border-b-0 p-1.5 lg:p-2.5";

const Piece = ({
  category: { id, name },
  checked,
  onToggle,
}: {
  category: Category;
  checked: boolean;
  onToggle: () => void;
}) => (
  <li className="flex min-w-0">
    <label className="block-piece flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-sm border-2 px-2.5 py-1 font-heading text-sm leading-none select-none active:translate-y-px has-focus-visible:ring-3 has-focus-visible:ring-ring/50 lg:min-h-13 lg:gap-3 lg:px-3 lg:text-base">
      <input
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        className="sr-only"
      />
      <CategorySprite id={id} className="h-5 w-5 lg:h-6 lg:w-6" />
      {name}
    </label>
  </li>
);

/** Step one: the pieces to choose from, and the pile that the chosen ones make. */
const Pieces = ({ chosen, onToggleCategory }: FlowProps) => {
  const wellRef = useRef<HTMLDivElement>(null);
  // In the order they were chosen: the newest is on top.
  const pile = [...chosen].flatMap(
    (id) => CATEGORIES.find((category) => category.id === id) ?? []
  );
  const toggle = (id: string) => {
    play(wellRef.current, () => {
      onToggleCategory(id);
    });
  };

  return (
    <div className="flex flex-1 flex-col gap-4 lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-10">
      <div data-leave="" className="flex flex-col gap-4 lg:gap-6">
        <Heading
          title="Drop what you follow"
          intro="Each piece holds a dozen picks. They break open next."
        />
        <fieldset className="min-w-0">
          <legend className="sr-only">Categories</legend>
          <ul className="grid grid-cols-2 gap-2 lg:gap-2.5">
            {CATEGORIES.map((category) => (
              <Piece
                key={category.id}
                category={category}
                checked={chosen.has(category.id)}
                onToggle={() => {
                  toggle(category.id);
                }}
              />
            ))}
          </ul>
        </fieldset>
      </div>
      <div ref={wellRef} className={cn(wellClass, "min-h-28 overflow-hidden")}>
        {/* What the checkboxes say already, as a picture of it. */}
        <div
          aria-hidden="true"
          className="flex flex-col-reverse gap-1 lg:gap-1.5"
        >
          {pile.map(({ id, name, symbols }) => (
            <div
              key={id}
              data-flip={`slab:${id}`}
              data-from={`stock:${symbols[0]}`}
              data-tone={CATEGORIES.findIndex((other) => other.id === id) % 3}
              className="block-solid flex h-9 items-center gap-3 rounded-sm border-2 px-3 font-heading text-base leading-none lg:h-13 lg:px-4 lg:text-xl"
            >
              <CategorySprite id={id} className="h-5 w-5 lg:h-7 lg:w-7" />
              {name}
              <span className="ml-auto min-w-0 truncate pl-6 text-base opacity-75 max-lg:hidden">
                {symbols.join("  ")}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const Block = ({
  checked,
  onToggle,
  stock,
}: {
  checked: boolean;
  onToggle: FlowProps["onToggleStock"];
  stock: CollectedStock;
}) => {
  const [home = ""] = stock.categories;
  const move = moveOf(stock);
  return (
    <li
      data-flip={`stock:${stock.symbol}`}
      data-from={`slab:${home}`}
      className="flex w-1/3 p-0.5 sm:w-1/6 lg:w-1/4 lg:p-1 xl:w-1/6"
    >
      <label className="block-stock relative flex h-18 min-w-0 flex-1 cursor-pointer flex-col justify-between rounded-sm border-2 px-2 py-1.5 select-none active:translate-y-px has-focus-visible:ring-3 has-focus-visible:ring-ring/50 lg:h-28 lg:px-3 lg:py-2.5">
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
        <span className="flex items-start justify-between">
          <span
            data-symbol=""
            className="w-fit font-heading text-lg leading-none lg:text-2xl"
          >
            {stock.symbol}
          </span>
          {checked ? (
            <PixelTick className="h-3.5 w-5 lg:h-4 lg:w-6" />
          ) : (
            <CategorySprite
              id={home}
              className="h-3.5 w-3.5 opacity-70 lg:h-5 lg:w-5"
            />
          )}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[0.6875rem] leading-tight lg:text-sm">
            {stock.name}
          </span>
          <span className={cn("block-move text-xs tabular-nums", toneOf(move))}>
            {move.text}
          </span>
        </span>
      </label>
    </li>
  );
};

/** Step two: the pieces broken into stocks, to keep or to clear for others. */
const Pile = ({ onToggleStock, picked, sections }: FlowProps) => {
  const wellRef = useRef<HTMLDivElement>(null);
  const pool = collect(
    sections.map(({ category }) => category),
    Number.POSITIVE_INFINITY
  );
  const [next, setNext] = useState(WAVE);
  const [board, setBoard] = useState<readonly string[]>(() => {
    const wave = pool.slice(0, WAVE).map(({ symbol }) => symbol);
    return [...picked.filter((symbol) => !wave.includes(symbol)), ...wave];
  });
  const known = new Map(pool.map((stock) => [stock.symbol, stock]));
  const kept = new Map(
    stocksBy(picked).map((stock) => [
      stock.symbol,
      { ...stock, categories: [] },
    ])
  );
  const blocks = board.flatMap(
    (symbol): CollectedStock | [] => known.get(symbol) ?? kept.get(symbol) ?? []
  );
  const more = pool.length > WAVE;

  const drop = () => {
    // Round and round the pool, passing over what is kept.
    const rest = [...pool.slice(next), ...pool.slice(0, next)]
      .map(({ symbol }) => symbol)
      .filter((symbol) => !picked.includes(symbol));
    play(wellRef.current, () => {
      setBoard([
        ...board.filter((symbol) => picked.includes(symbol)),
        ...rest.slice(0, WAVE),
      ]);
      setNext((next + WAVE) % pool.length);
    });
  };

  return (
    <div className="flex flex-1 flex-col gap-4 lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-10">
      <div className="flex flex-col items-start gap-3 lg:gap-6">
        <Heading
          title="Keep the good ones"
          intro={
            more
              ? "Tap to keep a block. Clear the rest, and new ones fall."
              : "Tap a block to keep it on your watchlist."
          }
        />
        {more && (
          <Button variant="secondary" onClick={drop} className="h-11">
            Clear and drop more
          </Button>
        )}
      </div>
      <div ref={wellRef} className={cn(wellClass, "overflow-hidden")}>
        <ul className="flex flex-wrap-reverse content-start">
          {blocks.map((stock) => (
            <Block
              key={stock.symbol}
              stock={stock}
              checked={picked.includes(stock.symbol)}
              onToggle={onToggleStock}
            />
          ))}
        </ul>
      </div>
    </div>
  );
};

/**
 * Categories are pieces that drop onto a pile. The pile then breaks into blocks, one for each
 * stock: keep some, clear the others, and new ones fall on top of what was kept.
 */
export const Blocks = (flow: FlowProps) => (
  <Frame flow={flow} tokens={<Symbols picked={flow.picked} />}>
    {flow.step === "categories" ? <Pieces {...flow} /> : <Pile {...flow} />}
  </Frame>
);
