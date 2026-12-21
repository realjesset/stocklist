import { TanStackDevtools } from "@tanstack/react-devtools";
import type { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtoolsPanel } from "@tanstack/react-query-devtools";
import { Outlet, createRootRouteWithContext } from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";

import { DitherBackdrop } from "@/components/theme/dither-backdrop";

export interface RouterContext {
  queryClient: QueryClient;
}

const RootLayout = () => (
  <>
    <DitherBackdrop />
    <Outlet />
    <TanStackDevtools
      // Bottom right belongs to the theme switcher.
      config={{ position: "bottom-left" }}
      plugins={[
        { name: "TanStack Router", render: <TanStackRouterDevtoolsPanel /> },
        { name: "TanStack Query", render: <ReactQueryDevtoolsPanel /> },
      ]}
    />
  </>
);

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
});
