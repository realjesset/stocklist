import { Autocomplete } from "@base-ui/react/autocomplete";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useId } from "react";
import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";

import { SEARCH_FIELD_ID } from "./field";
import { Key } from "./key";
import type { Results } from "./results";
import { MOD } from "./shortcut";

/* What the search of every skin is put together from. */

export type InputProps = ComponentProps<typeof Autocomplete.Input>;

/** The text field with the button that clears it, for a box that each skin draws around them. */
export const SearchInput = ({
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
    <>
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
      <span id={hint} hidden>
        Enter opens a stock. {MOD === "⌘" ? "Command" : "Control"} and Enter
        adds it to your watchlist, or takes it off.
      </span>
    </>
  );
};

const hintFor = (isOn: boolean, noRoom: boolean) => {
  if (isOn) {
    return "Take off your watchlist";
  }
  return noRoom ? "Your watchlist is full" : "Add to watchlist";
};

/** What the keys do. The text field says the same to those who cannot see it. */
export const Hints = ({
  className,
  isOn,
  noRoom,
}: {
  className?: string;
  isOn: boolean;
  noRoom: boolean;
}) => (
  <p
    aria-hidden="true"
    className={cn(
      "flex h-11 shrink-0 items-center gap-5 px-4 text-xs text-muted-foreground",
      className
    )}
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
export const Said = ({
  asked,
  failed,
  isFresh,
  isOffline,
  onRetry,
  stocks,
  total,
}: Results) => {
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

export const More = () => (
  <p className="px-3 py-3 text-sm text-muted-foreground">
    There are more. Type on to narrow it down.
  </p>
);
