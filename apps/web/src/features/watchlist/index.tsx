import { useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useRef } from "react";

import { EmptyWatchlist } from "@/components/empty-watchlist";
import { useHeight } from "@/lib/use-height";
import { useMediaQuery } from "@/lib/use-media-query";
import { useWatchlist } from "@/lib/watchlist/store";

import { ChartDefs } from "./chart";
import { Desktop } from "./desktop";
import { inOrder, useHoldings } from "./holdings";
import type { PageProps } from "./page";
import { Phone } from "./phone";

/** The home page of someone who has picked: how their stocks are doing. */
export const Watchlist = ({
  onView,
  view,
}: Pick<PageProps, "onView" | "view">) => {
  const router = useRouter();
  const { symbols: picked } = useWatchlist();
  const symbols = useMemo(() => inOrder(picked), [picked]);
  const wide = useMediaQuery("(min-width: 64rem)");
  const Layout = wide ? Desktop : Phone;
  // The first again when the one in the address is not on the list, or no longer.
  const large =
    symbols.find((symbol) => symbol === view.stock) ?? symbols.at(0);
  const chosen = wide ? large : undefined;
  const cover = useHeight();
  const holdings = useHoldings({
    chosen,
    covered: cover.height,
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

  if (symbols.length === 0) {
    return <EmptyWatchlist />;
  }
  return (
    <>
      <ChartDefs />
      <Layout
        chosen={chosen}
        coverRef={cover.measure}
        headingRef={headingRef}
        holdings={holdings}
        onView={onView}
        view={view}
      />
    </>
  );
};
