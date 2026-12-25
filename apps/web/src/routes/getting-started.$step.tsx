import { createFileRoute, redirect } from "@tanstack/react-router";

import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { GettingStarted } from "@/features/getting-started";
import { warmCatalogue } from "@/features/getting-started/catalogue";
import { Pending } from "@/features/getting-started/classic/pending";
import { bare, isStep } from "@/features/getting-started/flow";
import { warmScene } from "@/features/getting-started/orbit/load-scene";
import { getThemeState } from "@/lib/theme/store";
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

/**
 * Stands in for the page while its code loads, which is only seen on a slow network: the frame
 * and the skeleton are the page's own, so it turns into the page without a change.
 */
const GettingStartedPending = () => {
  const { step } = Route.useParams();

  return (
    <div data-scale-with-window="">
      <Pending step={step} />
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
    // checks that they still exist, once it knows which there are.
    const step =
      getWatchlist().categories.length === 0 ? "categories" : params.step;
    // Any other name shows the first step: give it that address as well. A slash at the end is
    // left alone: to the router both are one address, and it would redirect without end.
    if (!bare(location.pathname).endsWith(`/${step}`)) {
      redirect({
        params: { step },
        replace: true,
        throw: true,
        to: "/getting-started/$step",
      });
    }
  },
  // Nothing waits for this: the page shows what has loaded. The home page preloads this route, so
  // it has mostly run by the time someone gets here.
  // Between the steps there is nothing to add: the page is there and asks for itself.
  loader: ({ cause, context: { queryClient }, params: { step } }) => {
    if (cause !== "stay") {
      void warmCatalogue(queryClient);
      // The carousel only asks for its code once it is there, which is after the categories.
      if (step === "categories" && getThemeState().applied.skin === "orbit") {
        void warmScene();
      }
    }
  },
  component: GettingStartedPage,
  pendingComponent: GettingStartedPending,
  // Soon, and for no longer than it takes: the skeleton in it waits a moment by itself.
  pendingMs: 150,
  pendingMinMs: 0,
});
