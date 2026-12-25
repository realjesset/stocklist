import {
  useLocation,
  useNavigate,
  useRouter,
  useSearch,
} from "@tanstack/react-router";
import type { RegisteredRouter } from "@tanstack/react-router";
import { useCallback, useEffect } from "react";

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

// Going back takes a moment, and a second press in it would go back twice. The drawer and the
// shortcut for the search both close a stock, so they share this.
let isLeaving = false;

/** Closes the open stock, to what it was opened from. */
export const closeStock = (router: RegisteredRouter) => {
  if (router.state.location.state.openedStock === true) {
    if (!isLeaving) {
      isLeaving = true;
      window.addEventListener(
        "popstate",
        () => {
          isLeaving = false;
        },
        { once: true }
      );
      router.history.back();
    }
    return;
  }
  // Come in by a link: one step back is another site.
  void router.navigate({
    replace: true,
    resetScroll: false,
    search: (before) => ({ ...before, stock: undefined }),
    to: ".",
  });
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
    closeStock(router);
  }, [router]);

  return { close, open };
};

/**
 * On a large window, only the watchlist has a place for the open stock. When the window grows
 * while a drawer is open over another page, or a link leads to such a page, it goes there.
 */
export const useStockInPlace = (wide: boolean) => {
  const navigate = useNavigate();
  const { stock } = useSearch({ from: "/_app" });
  const pathname = useLocation({ select: (location) => location.pathname });
  const isMisplaced = wide && stock !== undefined && pathname !== "/watchlist";

  useEffect(() => {
    if (isMisplaced) {
      void navigate({ replace: true, search: true, to: "/watchlist" });
    }
  }, [isMisplaced, navigate]);
};
