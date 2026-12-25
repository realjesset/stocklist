import {
  Outlet,
  createFileRoute,
  lazyRouteComponent,
  retainSearchParams,
  stripSearchParams,
  useLocation,
} from "@tanstack/react-router";
import { Suspense } from "react";

import { AppNav } from "@/components/app-nav";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { useSearchShortcut } from "@/features/search/shortcut";
import { ChartDefs } from "@/features/stock/chart";
import { useStockInPlace } from "@/features/stock/use-view";
import { DEFAULT_VIEW, readView } from "@/features/stock/view";
import { useAppliedTheme } from "@/lib/theme/store";
import { useWide } from "@/lib/wide";

/*
 * Neither is part of a page at first, so their code comes after it. Whether they are open is kept
 * elsewhere: what was pressed before they are there opens once they are.
 */
const SearchDialog = lazyRouteComponent(
  async () => await import("@/features/search/dialog"),
  "SearchDialog"
);
const StockDrawer = lazyRouteComponent(
  async () => await import("@/features/stock/drawer"),
  "StockDrawer"
);

/**
 * What stays while someone goes from page to page, once they are past getting started. The
 * window reaches under a phone's notch (`viewport-fit=cover` in index.html): the pages do not.
 */
const AppLayout = () => {
  const wide = useWide();
  const { skin } = useAppliedTheme();
  // The orbit skin's watchlist shows the open stock itself, on a window of any size.
  const isShown = useLocation({
    select: ({ pathname }) => skin === "orbit" && pathname === "/watchlist",
  });
  useSearchShortcut();
  useStockInPlace(wide);

  return (
    <div
      data-scale-with-window=""
      className="pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]"
    >
      <ChartDefs />
      <Outlet />
      <AppNav />
      <ThemeSwitcher />
      {/* A small window has a page for the search, and a large one a place for the stock. */}
      <Suspense>
        {wide && <SearchDialog />}
        {!wide && !isShown && <StockDrawer />}
      </Suspense>
    </div>
  );
};

export const Route = createFileRoute("/_app")({
  // Every page carries how charts are drawn, so that they are as they were on the way back to
  // them. The open stock is of the page it was opened on.
  validateSearch: readView,
  search: {
    middlewares: [
      // The first has the last word: what is kept can be a default too.
      stripSearchParams(DEFAULT_VIEW),
      retainSearchParams(["chart", "range"]),
    ],
  },
  component: AppLayout,
});
