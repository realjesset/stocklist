import { useEffect, useRef } from "react";

import { ToWatchlist } from "@/components/to-watchlist";
import { useOpenStock } from "@/features/stock/use-view";

import { StockSearch } from "./stock-search";

/** The search as a page of its own, for a phone. */
export const Search = () => {
  const { open } = useOpenStock();
  const inputRef = useRef<HTMLInputElement>(null);

  // On a touch screen, the keyboard would cover what the page has to offer before any typing.
  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) {
      inputRef.current?.focus();
    }
  }, []);

  return (
    <main className="mx-auto min-h-svh w-full max-w-3xl px-4 pt-1 pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pt-8">
      <ToWatchlist />
      <h1 className="sr-only">Search</h1>
      <StockSearch inputRef={inputRef} onOpen={open} />
    </main>
  );
};
