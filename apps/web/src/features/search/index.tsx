import { ToWatchlist } from "@/components/to-watchlist";
import { useOpenStock } from "@/features/stock/use-view";

import { StockSearch } from "./stock-search";

/** The search as a page of its own, for a phone. */
export const Search = () => {
  const { open } = useOpenStock();

  return (
    <main className="mx-auto min-h-svh w-full max-w-3xl px-4 pt-1 pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pt-8">
      <ToWatchlist />
      <h1 className="sr-only">Search</h1>
      <StockSearch onOpen={open} />
    </main>
  );
};
