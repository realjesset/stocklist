import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";

import { Watchlist } from "@/features/watchlist";
import { warmHoldings } from "@/features/watchlist/holdings";
import type { View } from "@/features/watchlist/view";

const WatchlistPage = () => {
  const view = Route.useSearch();
  const navigate = Route.useNavigate();

  const onView = useCallback(
    (change: Partial<View>) => {
      void navigate({
        replace: true,
        // The charts change where they are: whoever has scrolled stays there.
        resetScroll: false,
        search: (before) => ({ ...before, ...change }),
      });
    },
    [navigate]
  );

  return <Watchlist view={view} onView={onView} />;
};

export const Route = createFileRoute("/_app/watchlist")({
  loaderDeps: ({ search }) => ({ range: search.range }),
  // Nothing waits for this: the page shows what has loaded.
  // For another range there is nothing to add: the page is there, and asks for what is in view.
  loader: ({ cause, context: { queryClient }, deps: { range } }) => {
    if (cause !== "stay") {
      void warmHoldings(queryClient, range);
    }
  },
  component: WatchlistPage,
});
