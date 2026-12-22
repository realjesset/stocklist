import { t } from "elysia";

export const healthModels = {
  Health: t.Object(
    {
      status: t.Literal("ok"),
      uptime: t.Number({
        description: "Seconds since the process started.",
        examples: [42.5],
      }),
      timestamp: t.String({
        format: "date-time",
        description: "Server time, ISO 8601.",
      }),
    },
    { description: "Service health snapshot." }
  ),
};
