import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

import { closeStock } from "@/features/stock/use-view";
import { isWide } from "@/lib/wide";

import { isSearchOpen, setSearchOpen } from "./open";

const isMac = /Mac|iPhone|iPad/u.test(navigator.userAgent);

/** The key that goes with K and with Enter, as it is written on the keyboard. */
export const MOD = isMac ? "⌘" : "Ctrl";

/** The `id` of the text field on the search page. The one in the dialog has none. */
export const SEARCH_FIELD_ID = "search-field";

let isFieldAwaited = false;

/** Whether the shortcut led to the search page, whose text field was not there yet. Asks once. */
export const takeAwaitedField = () => {
  const wasAwaited = isFieldAwaited;
  isFieldAwaited = false;
  return wasAwaited;
};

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
      const { pathname, search } = router.state.location;
      if (pathname !== "/search") {
        isFieldAwaited = true;
        void router.navigate({ to: "/search" });
        return;
      }
      if (search.stock !== undefined) {
        closeStock(router);
      }
      const field = document.querySelector<HTMLElement>(`#${SEARCH_FIELD_ID}`);
      field?.focus();
      isFieldAwaited = field === null;
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [router]);
};
