import { Elysia } from "elysia";

import { env } from "./config/env";
import { health } from "./modules/health";
import { market } from "./modules/market";
import { openapiPlugin } from "./openapi";
import { createProvider } from "./providers";

const provider = createProvider(env.marketDataProvider);

export const app = new Elysia({
  // A client that cannot keep up is dropped once this much is waiting for it here. What the
  // operating system had buffered by then still arrives first; `relayedAt` shows its age.
  websocket: { backpressureLimit: 1024 * 1024, closeOnBackpressureLimit: true },
})
  .use(openapiPlugin)
  .group("/api", (api) => api.use(health).use(market(provider)));
