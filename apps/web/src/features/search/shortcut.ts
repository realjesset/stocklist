import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { isWide } from "@/lib/wide";

import { isSearchOpen, setSearchOpen } from "./open";

const isMac = /Mac|iPhone|iPad/u.test(navigator.userAgent);

/** The key that goes with K and with Enter, as it is written on the keyboard. */
export const MOD = isMac ? "⌘" : "Ctrl";

/** Command or Control and K: the search from anywhere, and back. A small window has a page for it. */
export const useSearchShortcut = () => {
  const navigate = useNavigate();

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
      } else {
        void navigate({ to: "/search" });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [navigate]);
};
