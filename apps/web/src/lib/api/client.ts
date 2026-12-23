import { treaty } from "@elysiajs/eden";
import type { App } from "@stocklist/api";
import { createTreatyQuery } from "treaty-query";

/**
 * Typed client for the API. The API must be reachable on the web origin under
 * `/api`: the Vite proxy does that in dev, a reverse proxy has to in production.
 */
export const client = treaty<App>(window.location.origin, {
  // Eden would turn ISO date strings into Date objects, which the route types do not describe.
  parseDate: false,
});

/** For requests that change something: `tq.api.<route>.post.useMutation()`. Needs `tq.Provider`. */
export const tq = createTreatyQuery<App>();

/** Builds the entries of `queries.ts`. Nothing else should need it. */
export const helpers = tq.createHelpers({ client });
