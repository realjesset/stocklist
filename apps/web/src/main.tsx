import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createRouter } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { client, tq } from "@/lib/api/client";
import { queryClient } from "@/lib/api/query-client";

import { routeTree } from "./routeTree.gen";

import "./styles.css";

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: "intent",
  // TanStack Query owns freshness, so a preload always goes through its cache.
  defaultPreloadStaleTime: 0,
  // The browser gives up on a reload if the page is not drawn yet when it has loaded.
  scrollRestoration: true,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

const root = document.querySelector("#root");
if (!root) {
  throw new Error("index.html has no #root element to mount the app in");
}

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <tq.Provider client={client}>
        <RouterProvider router={router} />
      </tq.Provider>
    </QueryClientProvider>
  </StrictMode>
);
