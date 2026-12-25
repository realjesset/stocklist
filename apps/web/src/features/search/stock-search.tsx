import { Autocomplete } from "@base-ui/react/autocomplete";
import {
  Add01Icon,
  Cancel01Icon,
  Search01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import {
  memo,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ComponentProps } from "react";

import { StockLogo } from "@/components/stock-logo";
import { Button } from "@/components/ui/button";
import { Bar, Wave } from "@/components/waiting";
import type { Stock } from "@/lib/api/queries";
import { isFull, toggleSymbol, useWatchlist } from "@/lib/watchlist/store";

import { SEARCH_FIELD_ID, readTypedAhead } from "./field";
import { Key } from "./key";
import { useResults } from "./results";
import { MOD } from "./shortcut";
import { useSuggestions } from "./suggestions";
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

const hintFor = (isOn: boolean, noRoom: boolean) => {
  if (isOn) {
    return "Take off your watchlist";
  }
  return noRoom ? "Your watchlist is full" : "Add to watchlist";
};

/* How much of a list's own box is covered: the arrow keys keep a stock clear of that. On a page
 * it is the field above and what floats below, and in a dialog nothing. */
const CLEAR = {
  dialog: "[--clear-bottom:0.5rem] [--clear-top:0.5rem]",
  page: "[--clear-bottom:calc(7rem+env(safe-area-inset-bottom))] [--clear-top:calc(4.5rem+env(safe-area-inset-top))]",
};

/** What the keys do. The text field says the same to those who cannot see it. */
const Hints = ({ isOn, noRoom }: { isOn: boolean; noRoom: boolean }) => (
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
      {hintFor(isOn, noRoom)}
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

const NONE: readonly Stock[] = [];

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
}) => {
  const hint = useId();

  return (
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
        <Autocomplete.Input
          ref={inputRef}
          id={inDialog ? undefined : SEARCH_FIELD_ID}
          aria-label="Search stocks"
          aria-describedby={hint}
          aria-keyshortcuts="Meta+Enter Control+Enter"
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
      <span id={hint} hidden>
        Enter opens a stock. {MOD === "⌘" ? "Command" : "Control"} and Enter
        adds it to your watchlist, or takes it off.
      </span>
      {inDialog && <Key>esc</Key>}
    </div>
  );
};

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
  const [text, setText] = useState(readTypedAhead);
  const [highlighted, setHighlighted] = useState<Stock>();
  const watchlist = useWatchlist();
  const suggestions = useSuggestions();
  const results = useResults(text);
  const { asked, failed, isFresh, isOffline, stocks, total } = results;
  /** The list is for another text than the one in the field: it is there to see, not to press. */
  const isStale = asked !== "" && !isFresh;
  const isShown = !failed && !isOffline;
  const found = (isShown ? stocks : undefined) ?? NONE;
  const groups: readonly Group[] = useMemo(
    () => (asked === "" ? suggestions : [{ items: found, name: "Results" }]),
    [asked, found, suggestions]
  );
  const on = new Set(watchlist.symbols);
  const noRoom = isFull(watchlist.symbols);

  const onChoose = useCallback(
    (stock: Stock) => {
      if (!isStale) {
        onOpen(stock);
      }
    },
    [isStale, onOpen]
  );
  const [said, setSaid] = useState("");
  const onToggle = useCallback(
    ({ symbol }: Stock) => {
      if (!isStale) {
        const isOn = toggleSymbol(symbol);
        setSaid(`${symbol} is ${isOn ? "on" : "not on"} your watchlist`);
      }
    },
    [isStale]
  );

  const enteredRef = useRef(false);
  const onKeyDown: InputProps["onKeyDown"] = (event) => {
    if (event.nativeEvent.isComposing) {
      return;
    }
    if (event.key === " " && text === "") {
      // In a blank field it would open the first stock.
      event.preventBaseUIHandler();
    } else if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      if (highlighted) {
        onToggle(highlighted);
      }
    } else if (event.key === "Enter" && isStale) {
      event.preventDefault();
      event.preventBaseUIHandler();
      enteredRef.current = isShown;
    }
  };

  // Enter came before the results for what was typed did: it is meant for the first of those.
  const first = isFresh ? stocks?.at(0) : undefined;
  useEffect(() => {
    if (!isShown) {
      enteredRef.current = false;
    } else if (enteredRef.current && first) {
      enteredRef.current = false;
      onChoose(first);
    }
  }, [first, isShown, onChoose]);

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
            ? cn(
                "min-h-0 flex-1 overflow-y-auto overscroll-contain p-2",
                CLEAR.dialog
              )
            : cn("-mx-3", CLEAR.page)
        }
      >
        <Said {...results} />
        <output className="sr-only">{said}</output>
        {asked !== "" && isShown && stocks === undefined && <Waiting />}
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
                      onToggle={onToggle}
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
        <Hints
          isOn={highlighted !== undefined && on.has(highlighted.symbol)}
          noRoom={noRoom}
        />
      )}
    </Autocomplete.Root>
  );
};
