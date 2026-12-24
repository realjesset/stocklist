import { Autocomplete } from "@base-ui/react/autocomplete";
import {
  Add01Icon,
  Cancel01Icon,
  Search01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useEffect, useRef, useState } from "react";
import type { ComponentProps } from "react";

import { StockLogo } from "@/components/stock-logo";
import { Button } from "@/components/ui/button";
import { Bar, Wave } from "@/components/waiting";
import type { Stock } from "@/lib/api/queries";
import { isFull, toggleSymbol, useWatchlist } from "@/lib/watchlist/store";

import { Key } from "./key";
import { useResults } from "./results";
import { MOD } from "./shortcut";
import { remember, useSuggestions } from "./suggestions";
import type { Group } from "./suggestions";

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
const Result = ({
  isOn,
  noRoom,
  onChoose,
  stock,
}: {
  isOn: boolean;
  noRoom: boolean;
  onChoose: (stock: Stock) => void;
  stock: Stock;
}) => (
  <div role="presentation" className="relative">
    <Autocomplete.Item
      value={stock}
      onClick={() => {
        onChoose(stock);
      }}
      className="flex h-16 cursor-pointer scroll-my-2 items-center gap-3 rounded-lg pr-15 pl-3 outline-hidden select-none active:bg-muted lg:h-14 pointer-fine:data-highlighted:bg-accent"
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
        toggleSymbol(stock.symbol);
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
);

/** What the keys do. The search works without knowing them. */
const Hints = ({ isOn }: { isOn: boolean }) => (
  <p
    aria-hidden="true"
    className="flex h-11 shrink-0 items-center gap-5 border-t px-4 text-xs text-muted-foreground"
  >
    <span className="flex items-center gap-1.5">
      <Key>↑</Key>
      <Key>↓</Key> Move
    </span>
    <span className="flex items-center gap-1.5">
      <Key>↵</Key> Open
    </span>
    <span className="ml-auto flex items-center gap-1.5">
      <Key>{MOD}</Key>
      <Key>↵</Key>
      {isOn ? "Take off your watchlist" : "Add to watchlist"}
    </span>
  </p>
);

/** What it says in place of results, or about them to those who cannot see them. */
const Said = ({
  asked,
  failed,
  isFresh,
  isOffline,
  onRetry,
  stocks,
  total,
}: ReturnType<typeof useResults>) => {
  const none = isFresh && stocks?.length === 0;
  const isShown = asked !== "" && (failed || isOffline || none);

  return (
    <>
      {/* It is always there: only then is a change in it read out. */}
      <Autocomplete.Status
        className={
          isShown ? "px-3 py-6 text-pretty text-muted-foreground" : "sr-only"
        }
      >
        {asked !== "" && (
          <>
            {isOffline && "You are offline. It goes on once you are back."}
            {!isOffline && failed && "Search did not work."}
            {none &&
              `No stock called “${asked}”. Try the company’s name or its symbol.`}
            {isFresh && !none && `${total} found`}
          </>
        )}
      </Autocomplete.Status>
      {asked !== "" && failed && !isOffline && (
        <Button variant="outline" onClick={onRetry} className="mx-3 mb-3">
          Try again
        </Button>
      )}
    </>
  );
};

type InputProps = ComponentProps<typeof Autocomplete.Input>;

const Field = ({
  inDialog,
  inputRef,
  isBlank,
  onKeyDown,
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
        : "sticky top-[env(safe-area-inset-top)] z-10 bg-background py-2"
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
      <Autocomplete.Input
        ref={inputRef}
        aria-label="Search stocks"
        placeholder="A company or its symbol"
        inputMode="search"
        enterKeyHint="go"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        onKeyDown={onKeyDown}
        // No smaller than 1rem: iOS would zoom in.
        className="h-full min-w-0 flex-1 bg-transparent text-base outline-hidden placeholder:text-muted-foreground lg:text-lg"
      />
      {!isBlank && (
        <Autocomplete.Clear
          aria-label="Clear"
          className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground outline-hidden hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <HugeiconsIcon
            icon={Cancel01Icon}
            strokeWidth={2}
            className="size-5"
          />
        </Autocomplete.Clear>
      )}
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
  onOpen: (symbol: string) => void;
}) => {
  const [text, setText] = useState("");
  const [highlighted, setHighlighted] = useState<Stock>();
  const watchlist = useWatchlist();
  const suggestions = useSuggestions();
  const results = useResults(text);
  const { asked, failed, isFresh, isOffline, stocks, total } = results;
  const isStale = asked !== "" && !isFresh;
  const isShown = !failed && !isOffline;
  const found = isShown ? (stocks ?? []) : [];
  const groups: readonly Group[] =
    asked === "" ? suggestions : [{ items: found, name: "Results" }];
  const on = new Set(watchlist.symbols);
  const noRoom = isFull(watchlist);

  const onChoose = (stock: Stock) => {
    remember(stock);
    onOpen(stock.symbol);
  };

  const enteredRef = useRef(false);
  const onKeyDown: InputProps["onKeyDown"] = (event) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) {
      return;
    }
    if (event.metaKey || event.ctrlKey) {
      event.preventDefault();
      if (highlighted) {
        toggleSymbol(highlighted.symbol);
      }
    } else if (isStale) {
      event.preventDefault();
      event.preventBaseUIHandler();
      enteredRef.current = true;
    }
  };

  // Enter came before the results for what was typed did: it is meant for the first of those.
  const first = isFresh ? stocks?.at(0) : undefined;
  useEffect(() => {
    if (enteredRef.current && first) {
      enteredRef.current = false;
      remember(first);
      onOpen(first.symbol);
    }
  }, [first, onOpen]);

  return (
    <Autocomplete.Root
      inline
      open
      autoHighlight="always"
      keepHighlight
      // The API has already chosen them and put them in order.
      filter={null}
      items={groups}
      itemToStringValue={({ symbol }: Stock) => symbol}
      value={text}
      onValueChange={(next, { reason }) => {
        // Pressing a stock would write its symbol here.
        if (reason !== "item-press") {
          enteredRef.current = false;
          setText(next);
        }
      }}
      onItemHighlighted={setHighlighted}
    >
      <Field
        inDialog={inDialog}
        inputRef={inputRef}
        isBlank={text === ""}
        onKeyDown={onKeyDown}
      />
      <div
        className={
          inDialog
            ? "min-h-0 flex-1 overflow-y-auto overscroll-contain p-2"
            : "-mx-3"
        }
      >
        <Said {...results} />
        {asked !== "" && isShown && stocks === undefined && <Waiting />}
        <Autocomplete.List>
          {(group: Group) =>
            group.items.length > 0 && (
              <Autocomplete.Group key={group.name} items={group.items}>
                <Autocomplete.GroupLabel
                  className={
                    asked === ""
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
                      stock={stock}
                    />
                  )}
                </Autocomplete.Collection>
              </Autocomplete.Group>
            )
          }
        </Autocomplete.List>
        {asked !== "" && isShown && total > found.length && (
          <p className="px-3 py-3 text-sm text-muted-foreground">
            There are more. Type on to narrow it down.
          </p>
        )}
      </div>
      {inDialog && (
        <Hints isOn={highlighted !== undefined && on.has(highlighted.symbol)} />
      )}
    </Autocomplete.Root>
  );
};
