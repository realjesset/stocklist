import { useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useRef } from "react";

import { EmptyWatchlist } from "@/components/empty-watchlist";
import { useAppliedTheme } from "@/lib/theme/store";
import { useHeight } from "@/lib/use-height";
import { useMediaQuery } from "@/lib/use-media-query";
import { useWatchlist } from "@/lib/watchlist/store";

import { ChartDefs } from "./chart";
import { Desktop } from "./desktop";
import { inOrder, useHoldings } from "./holdings";
import type { PageProps } from "./page";
import { Phone } from "./phone";
import { Tide } from "./tide";

/** The home page of someone who has picked: how their stocks are doing. */
export const Watchlist = ({
  onView,
  view,
}: Pick<PageProps, "onView" | "view">) => {
  const router = useRouter();
  const { symbols: picked } = useWatchlist();
  const symbols = useMemo(() => inOrder(picked), [picked]);
  const wide = useMediaQuery("(min-width: 64rem)");
  const floats = useAppliedTheme().skin === "orbit";
  const List = wide ? Desktop : Phone;
  const Layout = floats ? Tide : List;
  const asked = symbols.find((symbol) => symbol === view.stock);
  // The list on a large window always has one open: the first, unless the address has another.
  const large = wide ? (asked ?? symbols.at(0)) : undefined;
  const chosen = floats ? asked : large;
  const cover = useHeight();
  const holdings = useHoldings({
    chosen,
    covered: cover.height,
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
