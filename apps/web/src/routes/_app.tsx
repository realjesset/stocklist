import {
  Outlet,
  createFileRoute,
  retainSearchParams,
  stripSearchParams,
} from "@tanstack/react-router";

import { AppNav } from "@/components/app-nav";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { DEFAULT_VIEW, readView } from "@/features/watchlist/view";

/** What stays while someone goes from page to page, once they are past getting started. */
const AppLayout = () => (
  <div data-scale-with-window="">
    <Outlet />
    <AppNav />
    <ThemeSwitcher />
  </div>
);

export const Route = createFileRoute("/_app")({
  // Every page carries it, so that the charts are as they were on the way back to them.
  validateSearch: readView,
  search: {
    middlewares: [
      // The first has the last word: what is kept can be a default too.
      stripSearchParams(DEFAULT_VIEW),
      retainSearchParams(["chart", "range", "stock"]),
    ],
  },
  component: AppLayout,
});
