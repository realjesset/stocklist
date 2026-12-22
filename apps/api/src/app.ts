import { Elysia } from "elysia";

import { health } from "./modules/health";
import { openapiPlugin } from "./openapi";

export const app = new Elysia()
  .use(openapiPlugin)
  .group("/api", (api) => api.use(health));
