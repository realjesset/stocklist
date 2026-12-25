import { Autocomplete } from "@base-ui/react/autocomplete";
import {
  Add01Icon,
  Search01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { memo } from "react";

import { StockLogo } from "@/components/stock-logo";
import { Bar, Wave } from "@/components/waiting";
import type { Stock } from "@/lib/api/queries";

import { Key } from "./key";
import { Hints, More, Said, SearchInput } from "./parts";
import type { InputProps } from "./parts";
import type { Group } from "./suggestions";
import { useStockSearch } from "./use-stock-search";

const WAITING_ROWS = ["first", "second", "third", "fourth", "fifth"];

const Waiting = () =>
  WAITING_ROWS.map((row) => (
    <Wave key={row} className="flex h-16 items-center gap-3 px-3 lg:h-14">
      <Bar late className="size-10 shrink-0 rounded-xl lg:size-9" />
      <span className="grid flex-1 gap-2">
        <Bar late className="w-14" />
        <Bar late className="w-40" />
      </span>
    </Wave>
  ));

/**
 * One stock that was found. An option of a list cannot have a button in it, so the one that adds
 * the stock lies over it, for pointers only. Others have the key for it, or the open stock's own.
 */
const Result = memo(
  ({
    isOn,
    noRoom,
    onChoose,
    onToggle,
    stock,
  }: {
    isOn: boolean;
    noRoom: boolean;
    onChoose: (stock: Stock) => void;
    onToggle: (stock: Stock) => void;
    stock: Stock;
  }) => (
    <div role="presentation" className="relative">
      <Autocomplete.Item
        value={stock}
        onClick={() => {
          onChoose(stock);
        }}
        className="flex h-16 cursor-pointer scroll-mt-(--clear-top) scroll-mb-(--clear-bottom) items-center gap-3 rounded-lg pr-15 pl-3 outline-hidden select-none active:bg-muted lg:h-14 pointer-fine:data-highlighted:bg-accent"
      >
        <StockLogo symbol={stock.symbol} className="size-10 lg:size-9" />
        <span className="min-w-0 flex-1">
          <span className="block font-heading leading-tight font-semibold">
            {stock.symbol}
          </span>
          <span className="block truncate text-sm text-muted-foreground">
            {stock.name}
          </span>
        </span>
        {isOn && <span className="sr-only">On your watchlist</span>}
      </Autocomplete.Item>
      <button
        type="button"
        aria-hidden="true"
        tabIndex={-1}
        disabled={noRoom && !isOn}
        title={isOn ? "Take it off your watchlist" : "Add to watchlist"}
        // The text field keeps the focus, and a phone its keyboard.
        onMouseDown={(event) => {
          event.preventDefault();
        }}
        onClick={() => {
          onToggle(stock);
        }}
        className="group absolute inset-y-0 right-1 grid w-12 place-items-center disabled:opacity-40"
      >
        <span
          className={cn(
            "grid size-8 place-items-center rounded-full border transition-colors duration-150 motion-reduce:transition-none",
            isOn
              ? "border-transparent bg-primary text-primary-foreground"
              : "border-input bg-card group-hover:border-foreground/50"
          )}
        >
          <HugeiconsIcon
            key={String(isOn)}
            icon={isOn ? Tick02Icon : Add01Icon}
            strokeWidth={2}
            className="size-4.5 animate-in duration-200 zoom-in-50 motion-reduce:animate-none"
          />
        </span>
      </button>
    </div>
  )
);
Result.displayName = "Result";

/* How much of a list's own box is covered: the arrow keys keep a stock clear of that. On a page
 * it is the field above and what floats below, and in a dialog nothing. */
const CLEAR = {
  dialog: "[--clear-bottom:0.5rem] [--clear-top:0.5rem]",
  page: "[--clear-bottom:calc(7rem+env(safe-area-inset-bottom))] [--clear-top:calc(4.5rem+env(safe-area-inset-top))]",
};

const Field = ({
  inDialog,
  ...input
}: {
  inDialog: boolean;
  inputRef: InputProps["ref"];
  isBlank: boolean;
  onKeyDown: InputProps["onKeyDown"];
}) => (
  <div
    className={cn(
      "flex shrink-0 items-center gap-3",
      inDialog
        ? "h-14 border-b pr-3 pl-4"
        : "sticky top-[env(safe-area-inset-top)] z-10 -mx-4 bg-background px-4 py-2"
    )}
  >
    <div
      className={cn(
        "flex min-w-0 flex-1 items-center gap-3",
        !inDialog &&
          "h-12 rounded-xl bg-muted pr-1 pl-3.5 focus-within:ring-3 focus-within:ring-ring/50"
      )}
    >
      <HugeiconsIcon
        icon={Search01Icon}
        strokeWidth={2}
        className="size-5 shrink-0 text-muted-foreground"
      />
      <SearchInput inDialog={inDialog} {...input} />
    </div>
    {inDialog && <Key>esc</Key>}
  </div>
);

/**
 * Finds any stock by its symbol or name. It is the same in the dialog of a large window, where it
 * scrolls by itself, and on the page of a phone, where the page does.
 */
export const StockSearch = ({
  inDialog = false,
  inputRef,
  onOpen,
}: {
  inDialog?: boolean;
  inputRef?: InputProps["ref"];
  onOpen: (stock: Stock) => void;
}) => {
  const {
    hasMore,
    highlighted,
    isStale,
    isWaiting,
    noRoom,
    on,
    onChoose,
    onKeyDown,
    onToggle,
    results,
    root,
    said,
    text,
  } = useStockSearch(onOpen);

  return (
    <Autocomplete.Root {...root}>
      <Field
        inDialog={inDialog}
        inputRef={inputRef}
        isBlank={text === ""}
        onKeyDown={onKeyDown}
      />
      <div
        className={
          inDialog
            ? cn(
                "min-h-0 flex-1 overflow-y-auto overscroll-contain p-2",
                CLEAR.dialog
              )
            : cn("-mx-3", CLEAR.page)
        }
      >
        <Said {...results} />
        <output className="sr-only">{said}</output>
        {isWaiting && <Waiting />}
        <Autocomplete.List
          className={cn(
            "transition-opacity duration-150 motion-reduce:transition-none",
            // Most answers are here before it dims.
            isStale && "pointer-events-none opacity-50 delay-200"
          )}
        >
          {(group: Group) =>
            group.items.length > 0 && (
              <Autocomplete.Group key={group.name} items={group.items}>
                <Autocomplete.GroupLabel
                  className={
                    results.asked === ""
                      ? "px-3 pt-3 pb-1 text-sm font-medium text-muted-foreground"
                      : "sr-only"
                  }
                >
                  {group.name}
                </Autocomplete.GroupLabel>
                <Autocomplete.Collection>
                  {(stock: Stock) => (
                    <Result
                      key={stock.symbol}
                      isOn={on.has(stock.symbol)}
                      noRoom={noRoom}
                      onChoose={onChoose}
                      onToggle={onToggle}
                      stock={stock}
                    />
                  )}
                </Autocomplete.Collection>
              </Autocomplete.Group>
            )
          }
        </Autocomplete.List>
        {hasMore && <More />}
      </div>
      {inDialog && (
        <Hints
          isOn={highlighted !== undefined && on.has(highlighted.symbol)}
          noRoom={noRoom}
          className="border-t"
        />
      )}
    </Autocomplete.Root>
  );
};
