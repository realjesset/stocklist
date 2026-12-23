import { createFileRoute, redirect } from "@tanstack/react-router";

import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { GettingStarted } from "@/features/getting-started";
import { isStep } from "@/features/getting-started/flow";
import { getWatchlist } from "@/lib/watchlist/store";

/**
 * Both steps are this one route, `/getting-started/categories` and `/getting-started/stocks`:
 * the page stays mounted from one to the other, so it keeps what was picked and can carry what
 * the steps share across the change.
 */
const GettingStartedPage = () => {
  const { step } = Route.useParams();

  return (
    <div data-scale-with-window="">
      <GettingStarted step={step} />
      <ThemeSwitcher />
    </div>
  );
};

export const Route = createFileRoute("/getting-started/$step")({
  params: {
    parse: ({ step }) => ({ step: isStep(step) ? step : "categories" }),
    stringify: ({ step }) => ({ step }),
  },
  beforeLoad: ({ location, params }) => {
    // The stocks come from the chosen categories: without any saved, start from those. The page
    // checks that they still exist, so that this file does not have to load the catalogue.
    const step =
      getWatchlist().categories.length === 0 ? "categories" : params.step;
    // Any other name shows the first step: give it that address as well. A slash at the end is
    // left alone: to the router both are one address, and it would redirect without end.
    if (!location.pathname.replace(/\/+$/u, "").endsWith(`/${step}`)) {
      redirect({
        params: { step },
        replace: true,
        throw: true,
        to: "/getting-started/$step",
      });
    }
  },
  component: GettingStartedPage,
});
