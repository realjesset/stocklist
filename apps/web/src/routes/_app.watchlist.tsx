import { createFileRoute } from "@tanstack/react-router";

import { Watchlist } from "@/features/watchlist";
import { warmHoldings } from "@/features/watchlist/holdings";

export const Route = createFileRoute("/_app/watchlist")({
  loaderDeps: ({ search }) => ({ range: search.range }),
  // Nothing waits for this: the page shows what has loaded.
  // For another range there is nothing to add: the page is there, and asks for what is in view.
  loader: ({ cause, context: { queryClient }, deps: { range } }) => {
    if (cause !== "stay") {
      void warmHoldings(queryClient, range);
    }
  },
  component: Watchlist,
});
