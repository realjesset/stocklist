import { createFileRoute, redirect } from "@tanstack/react-router";

import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { GettingStarted } from "@/prototypes/getting-started";
import { isStep } from "@/prototypes/getting-started/flow";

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
  // Any other name shows the first step: give it that address as well.
  beforeLoad: ({ location, params }) => {
    if (!location.pathname.endsWith(`/${params.step}`)) {
      redirect({
        params,
        replace: true,
        throw: true,
        to: "/getting-started/$step",
      });
    }
  },
  component: GettingStartedPage,
});
