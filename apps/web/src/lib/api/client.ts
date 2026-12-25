import { treaty } from "@elysiajs/eden";
import type { App } from "@slopwatch/api";
import { createTreatyQuery } from "treaty-query";

/**
 * Typed client for the API. The API must be reachable on the web origin under
 * `/api`: the Vite proxy does that in dev, a reverse proxy has to in production.
 */
export const client = treaty<App>(window.location.origin, {
  // Eden would turn ISO date strings into Date objects, which the route types do not describe.
  parseDate: false,
});

/** Turns a route of the API into options for TanStack Query. Used in `queries.ts` only. */
export const helpers = createTreatyQuery<App>().createHelpers({ client });
