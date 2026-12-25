import type { Autocomplete } from "@base-ui/react/autocomplete";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ComponentProps } from "react";

import type { Stock } from "@/lib/api/queries";
import { isFull, toggleSymbol, useWatchlist } from "@/lib/watchlist/store";

import { readTypedAhead } from "./field";
import { useResults } from "./results";
import { useSuggestions } from "./suggestions";
import type { Group } from "./suggestions";

type InputProps = ComponentProps<typeof Autocomplete.Input>;

const NONE: readonly Stock[] = [];

// Another function each time would have the list gone through again.
const symbolOf = ({ symbol }: Stock) => symbol;

/** All that the search does, for each skin to draw in its own way. */
export const useStockSearch = (onOpen: (stock: Stock) => void) => {
  const [text, setText] = useState(readTypedAhead);
  const [highlighted, setHighlighted] = useState<Stock>();
  const { symbols } = useWatchlist();
  const suggestions = useSuggestions();
  const results = useResults(text);
  const { asked, failed, isFresh, isOffline, stocks, total } = results;
  /** The list is for another text than the one in the field: it is there to see, not to press. */
  const isStale = asked !== "" && !isFresh;
  const isShown = !failed && !isOffline;
  const found = (isShown ? stocks : undefined) ?? NONE;
  const isAsked = asked !== "";
  const groups: readonly Group[] = useMemo(
    () => (isAsked ? [{ items: found, name: "Results" }] : suggestions),
    [found, isAsked, suggestions]
  );
  const on = useMemo(() => new Set(symbols), [symbols]);
  const noRoom = isFull(symbols);

  // Not a dependency: every row has these two, and would be drawn again for every letter.
  const isStaleRef = useRef(isStale);
  useLayoutEffect(() => {
    isStaleRef.current = isStale;
  }, [isStale]);
  const onChoose = useCallback(
    (stock: Stock) => {
      if (!isStaleRef.current) {
        onOpen(stock);
      }
    },
    [onOpen]
  );
  const [said, setSaid] = useState("");
  const onToggle = useCallback(({ symbol }: Stock) => {
    if (!isStaleRef.current) {
      const isOn = toggleSymbol(symbol);
      setSaid(`${symbol} is ${isOn ? "on" : "not on"} your watchlist`);
    }
  }, []);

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
      if (highlighted && noRoom && !on.has(highlighted.symbol)) {
        // The buttons for it cannot be pressed then. The key can, and has to say why not.
        setSaid(
          `Your watchlist is full. ${highlighted.symbol} was not added to it.`
        );
      } else if (highlighted) {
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
  const onFirst = useEffectEvent(onChoose);
  useEffect(() => {
    if (!isShown) {
      enteredRef.current = false;
    } else if (enteredRef.current && isFresh) {
      // Also when nothing was found: the Enter is not for what a later answer may have.
      enteredRef.current = false;
      if (first) {
        onFirst(first);
      }
    }
  }, [first, isFresh, isShown]);

  return {
    /** There are more results than the list has. */
    hasMore: asked !== "" && isShown && total > found.length,
    highlighted,
    isStale,
    /** Nothing is there yet, not even the results for an earlier text. */
    isWaiting: asked !== "" && isShown && stocks === undefined,
    noRoom,
    /** What is on the watchlist. */
    on,
    onChoose,
    onKeyDown,
    onToggle,
    results,
    /** For `Autocomplete.Root`. */
    root: {
      autoHighlight: "always" as const,
      // The API has already chosen them and put them in order.
      filter: null,
      inline: true,
      items: groups,
      itemToStringValue: symbolOf,
      keepHighlight: true,
      onItemHighlighted: setHighlighted,
      onValueChange: (next: string, { reason }: { reason: string }) => {
        // Pressing a stock would write its symbol here.
        if (reason !== "item-press") {
          enteredRef.current = false;
          setText(next);
        }
      },
      open: true,
      value: text,
    },
    /** What was just done, to be read out. */
    said,
    /** Newest first. */
    symbols,
    text,
  };
};
