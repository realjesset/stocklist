import { useNavigate, useRouter, useSearch } from "@tanstack/react-router";
import { useCallback } from "react";

import { isWide } from "@/lib/wide";

import type { View } from "./view";

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** A press in the app opened the stock, so what it was opened from is one step back. */
    openedStock?: boolean;
  }
}

/** What the address says is shown, and how to change that in place. */
export const useView = () => {
  const view = useSearch({ from: "/_app" });
  const navigate = useNavigate();

  const onView = useCallback(
    (change: Partial<View>) => {
      void navigate({
        replace: true,
        // It changes where it is: whoever has scrolled stays there.
        resetScroll: false,
        search: (before) => ({ ...before, ...change }),
        // What is one step back is still the same.
        state: true,
        to: ".",
      });
    },
    [navigate]
  );

  return { onView, view };
};

/**
 * Opens any stock, and closes it. On a large window it goes on the watchlist's large chart. On a
 * phone its drawer comes over the page one is on, as a step of its own: the back button closes it.
 */
export const useOpenStock = () => {
  const router = useRouter();

  const open = useCallback(
    (stock: string) => {
      if (isWide()) {
        const isThere = router.state.location.pathname === "/watchlist";
        void router.navigate({
          replace: isThere,
          // Whoever has scrolled the list stays there.
          resetScroll: !isThere,
          search: (before) => ({ ...before, stock }),
          to: "/watchlist",
        });
        return;
      }
      void router.navigate({
        resetScroll: false,
        search: (before) => ({ ...before, stock }),
        state: { openedStock: true },
        to: ".",
      });
    },
    [router]
  );

  const close = useCallback(() => {
    if (router.state.location.state.openedStock === true) {
      router.history.back();
      return;
    }
    // Come in by a link: one step back is another site.
    void router.navigate({
      replace: true,
      resetScroll: false,
      search: (before) => ({ ...before, stock: undefined }),
      to: ".",
    });
  }, [router]);

  return { close, open };
};
