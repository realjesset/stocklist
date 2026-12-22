import { createFileRoute, redirect } from "@tanstack/react-router";

import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { GettingStarted } from "@/prototypes/getting-started";
import { isStep } from "@/prototypes/getting-started/flow";
import { ideaOf } from "@/prototypes/getting-started/pixel/ideas";
import type { IdeaId } from "@/prototypes/getting-started/pixel/ideas";

/**
 * Both steps are this one route, `/getting-started/categories` and `/getting-started/stocks`:
 * the page stays mounted from one to the other, so it keeps what was picked and can carry what
 * the steps share across the change.
 */
const GettingStartedPage = () => {
  const { step } = Route.useParams();
  const { idea } = Route.useSearch();

  return (
    <div data-scale-with-window="">
      <GettingStarted idea={idea} step={step} />
      <ThemeSwitcher />
    </div>
  );
};

export const Route = createFileRoute("/getting-started/$step")({
  params: {
    parse: ({ step }) => ({ step: isStep(step) ? step : "categories" }),
    stringify: ({ step }) => ({ step }),
  },
  validateSearch: (search): { idea: IdeaId } => ({ idea: ideaOf(search.idea) }),
  // Any other name shows the first step: give it that address as well.
  beforeLoad: ({ location, params, search }) => {
    if (!location.pathname.endsWith(`/${params.step}`)) {
      redirect({
        params,
        replace: true,
        search,
        throw: true,
        to: "/getting-started/$step",
      });
    }
  },
  component: GettingStartedPage,
});
