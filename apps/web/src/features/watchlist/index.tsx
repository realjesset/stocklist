import { useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";

import { useSearchOpen } from "@/features/search/open";
import { useOpenStock, useView } from "@/features/stock/use-view";
import { useAppliedTheme } from "@/lib/theme/store";
import { useHeight } from "@/lib/use-height";
import { useWatchlist } from "@/lib/watchlist/store";
import { useWide } from "@/lib/wide";

import { Desktop } from "./desktop";
import { EmptyWatchlist } from "./empty";
import { inOrder, useHoldings } from "./holdings";
import { Phone } from "./phone";
import { Tide } from "./tide";
import { carriedBack } from "./tide/carry";
import type { Carried } from "./tide/carry";

/** The home page of someone who has picked: how their stocks are doing. */
export const Watchlist = () => {
  const { onView, view: current } = useView();
  const { open } = useOpenStock();
  const router = useRouter();
  const { symbols: picked } = useWatchlist();
  const symbols = useMemo(() => inOrder(picked), [picked]);
  const wide = useWide();
  const floats = useAppliedTheme().skin === "orbit";
  // Under the drawer the list stays as it was: closing that leads back to it. The scene has a
  // place of its own for the open stock.
  const isCovered = !wide && !floats && current.stock !== undefined;
  const [before, setBefore] = useState(current);
  // The scene's range is the page's own. Until the address has it again, it is shown already.
  const [carried, setCarried] = useState<Carried>();
  if (!isCovered && before !== current) {
    setBefore(current);
    setCarried(floats ? carriedBack(before, current) : undefined);
  }
  useEffect(() => {
    if (carried) {
      onView(carried);
    }
  }, [carried, onView]);
  const shown = useMemo(
    () => (carried ? { ...current, ...carried } : current),
    [carried, current]
  );
  const view = isCovered ? before : shown;
  const List = wide ? Desktop : Phone;
  const Layout = floats ? Tide : List;
  // Until one is opened, it is the one that was first. Taken off the list, it is still that one.
  const [first, setFirst] = useState(symbols.at(0));
  if (first === undefined && symbols.length > 0) {
    setFirst(symbols[0]);
  }
  const large = wide ? (view.stock ?? first) : undefined;
  const chosen = floats ? view.stock : large;
  const cover = useHeight();
  // The search of the orbit skin fills the window: nobody sees a price change behind it.
  const isUnderSearch = useSearchOpen() && floats;
  const holdings = useHoldings({
    chosen,
    covered: cover.height,
    paused: isCovered || isUnderSearch,
    range: view.range,
    symbols,
    whole: floats,
  });
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Coming from another page, what was pressed there is gone and nothing has the focus.
  useEffect(() => {
    if (
      document.activeElement === document.body &&
      router.history.canGoBack()
    ) {
      headingRef.current?.focus({ preventScroll: true });
    }
  }, [router]);

  if (symbols.length === 0 && chosen === undefined) {
    return <EmptyWatchlist />;
  }
  return (
    <Layout
      chosen={chosen}
      coverRef={cover.measure}
      headingRef={headingRef}
      holdings={holdings}
      onChoose={open}
      onView={onView}
      view={view}
    />
  );
};
