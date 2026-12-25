import {
  Home01Icon,
  News01Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { isOwnKey } from "@/features/getting-started/orbit/keys";

import { sampleOf } from "./samples";

export const TABS = [
  { icon: Home01Icon, id: "home", label: "Watchlist" },
  { icon: Search01Icon, id: "search", label: "Search" },
  { icon: News01Icon, id: "news", label: "News" },
] as const;
export type Tab = (typeof TABS)[number]["id"];

export const focusOn = (
  list: HTMLElement | null | undefined,
  symbol: string
) => {
  list
    ?.querySelector<HTMLElement>(`[data-row="${symbol}"] button`)
    ?.focus({ preventScroll: true });
};

/**
 * The app on the phone: which of its pages is on, and which stock is open over it. Escape closes
 * that, and the focus goes back to its `[data-row]` in the page, a `[data-layer]` with the tab's id.
 */
export const useSampleApp = (
  /** A stock or a tab was pressed. */
  onPoke: () => void
) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [opened, setOpened] = useState<string>();
  const [tab, setTab] = useState<Tab>("home");
  const open = sampleOf(opened);

  const close = () => {
    setOpened(undefined);
  };
  const poke = useEffectEvent(onPoke);
  const goBackTo = useEffectEvent((symbol: string) => {
    focusOn(
      rootRef.current?.querySelector<HTMLElement>(`[data-layer="${tab}"]`),
      symbol
    );
  });
  const wasOpen = useRef<string>(undefined);
  useEffect(() => {
    if (opened !== undefined) {
      poke();
    } else if (wasOpen.current !== undefined) {
      // Back to the stock, now that it can be reached again.
      goBackTo(wasOpen.current);
    }
    wasOpen.current = opened;
  }, [opened]);
  // On another control, such as the theme switcher, the key is that one's.
  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape" && open && isOwnKey(event, rootRef.current)) {
      event.preventDefault();
      close();
    }
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      onEscape(event);
    };
    window.addEventListener("keydown", listener);
    return () => {
      window.removeEventListener("keydown", listener);
    };
  }, []);

  return {
    close,
    /** The stock that is open, if any. */
    open,
    /** Opens a stock. The same function throughout. */
    openStock: setOpened,
    rootRef,
    setTab: (next: Tab) => {
      setTab(next);
      onPoke();
    },
    tab,
  };
};
