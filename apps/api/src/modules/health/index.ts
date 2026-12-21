import { Elysia } from "elysia";

import { tags } from "../../openapi/tags";
import { healthModels } from "./model";

export const health = new Elysia({
  name: "health",
  prefix: "/health",
  tags: [tags.health.name],
})
  .model(healthModels)
  .get(
    "",
    () => ({
      status: "ok" as const,
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    }),
    {
      response: { 200: "Health" },
      detail: {
        operationId: "getHealth",
        summary: "Health check",
        description: "Reports that the API process is up and serving requests.",
      },
    }
  );
