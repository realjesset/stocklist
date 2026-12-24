import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

import { isWide } from "@/lib/wide";

import { isSearchOpen, setSearchOpen } from "./open";

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** Its shortcut led to the search page: whoever uses that is about to type. */
    bySearchShortcut?: boolean;
  }
}

const isMac = /Mac|iPhone|iPad/u.test(navigator.userAgent);

/** The key that goes with K and with Enter, as it is written on the keyboard. */
export const MOD = isMac ? "⌘" : "Ctrl";

/** The `id` of the text field on the search page. The one in the dialog has none. */
export const SEARCH_FIELD_ID = "search-field";

/** Command or Control and K: the search from anywhere, and back. A small window has a page for it. */
export const useSearchShortcut = () => {
  const router = useRouter();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isShortcut =
        event.key.toLowerCase() === "k" &&
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey;
      if (!isShortcut) {
        return;
      }
      event.preventDefault();
      if (event.repeat) {
        return;
      }
      if (isWide()) {
        setSearchOpen(!isSearchOpen());
        return;
      }
      const { pathname, state } = router.state.location;
      if (pathname !== "/search") {
        // The page takes the focus itself once it is there.
        void router.navigate({
          state: { bySearchShortcut: true },
          to: "/search",
        });
        return;
      }
      // Back from a stock that is open over the page.
      if (state.openedStock === true) {
        router.history.back();
      } else {
        void router.navigate({ replace: true, to: "/search" });
      }
      document.querySelector<HTMLElement>(`#${SEARCH_FIELD_ID}`)?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [router]);
};
