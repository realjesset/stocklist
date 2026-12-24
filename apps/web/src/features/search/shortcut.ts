import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

import { isWide } from "@/lib/wide";

import { isSearchOpen, setSearchOpen } from "./open";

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
      // On the page already, it closes a stock that is open over it. The page takes the focus
      // itself when it is new.
      void router.navigate({
        replace: router.state.location.pathname === "/search",
        to: "/search",
      });
      document.querySelector<HTMLElement>(`#${SEARCH_FIELD_ID}`)?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [router]);
};
