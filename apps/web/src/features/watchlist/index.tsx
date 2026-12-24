import { useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";

import { EmptyWatchlist } from "@/components/empty-watchlist";
import { useOpenStock, useView } from "@/features/stock/use-view";
import { useHeight } from "@/lib/use-height";
import { useWatchlist } from "@/lib/watchlist/store";
import { useWide } from "@/lib/wide";

import { Desktop } from "./desktop";
import { inOrder, useHoldings } from "./holdings";
import { Phone } from "./phone";

/** The home page of someone who has picked: how their stocks are doing. */
export const Watchlist = () => {
  const { onView, view } = useView();
  const { open } = useOpenStock();
  const router = useRouter();
  const { symbols: picked } = useWatchlist();
  const symbols = useMemo(() => inOrder(picked), [picked]);
  const wide = useWide();
  const Layout = wide ? Desktop : Phone;
  // Until one is opened, it is the one that was first. Taken off the list, it is still that one.
  const [first, setFirst] = useState(symbols.at(0));
  if (first === undefined && symbols.length > 0) {
    setFirst(symbols[0]);
  }
  const chosen = wide ? (view.stock ?? first) : undefined;
  const cover = useHeight();
  const holdings = useHoldings({
    chosen,
    covered: cover.height,
    // The drawer is over the list.
    paused: !wide && view.stock !== undefined,
    range: view.range,
    symbols,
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
