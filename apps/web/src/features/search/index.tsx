import { useCallback, useEffect, useRef } from "react";

import { ToWatchlist } from "@/components/to-watchlist";
import { useOpenStock } from "@/features/stock/use-view";
import type { Stock } from "@/lib/api/queries";
import { useAppliedTheme } from "@/lib/theme/store";

import { Dive } from "./dive";
import { takeAwaitedField } from "./shortcut";
import { StockSearch } from "./stock-search";
import { remember } from "./suggestions";

/** The search as a page of its own, for a phone. */
export const Search = () => {
  const { open } = useOpenStock();
  const isDive = useAppliedTheme().skin === "orbit";
  const inputRef = useRef<HTMLInputElement>(null);

  // On a touch screen, the keyboard would cover what the page has to offer before any typing.
  useEffect(() => {
    const isAwaited = takeAwaitedField();
    if (isAwaited || window.matchMedia("(pointer: fine)").matches) {
      inputRef.current?.focus();
    }
  }, []);

  const onOpen = useCallback(
    (stock: Stock) => {
      remember(stock);
      open(stock.symbol);
    },
    [open]
  );

  if (isDive) {
    return (
      <main>
        <h1 className="sr-only">Search</h1>
        <Dive inputRef={inputRef} onOpen={onOpen}>
          <ToWatchlist />
        </Dive>
      </main>
    );
  }
  return (
    <main className="mx-auto min-h-svh w-full max-w-3xl px-4 pt-1 pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pt-8">
      <ToWatchlist />
      <h1 className="sr-only">Search</h1>
      <StockSearch inputRef={inputRef} onOpen={onOpen} />
    </main>
  );
};
