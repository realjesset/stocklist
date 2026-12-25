import { openapi } from "@elysiajs/openapi";

import pkg from "../../package.json";
import { tags } from "./tags";

/**
 * Serves the Scalar reference UI at `/openapi` and the raw document at
 * `/openapi/json`. Schemas registered with `.model()` are emitted under
 * `components.schemas` and referenced by `$ref` from each operation.
 */
export const openapiPlugin = openapi({
  path: "/openapi",
  documentation: {
    info: {
      title: "StockSlop API",
      version: pkg.version,
      description: "HTTP API for StockSlop.",
    },
    tags: Object.values(tags),
  },
});
