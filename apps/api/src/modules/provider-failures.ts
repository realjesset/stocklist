import { Elysia, t } from "elysia";

import { ProviderError } from "../providers/error";

/** For a module whose routes call a provider: answers a `ProviderError` with its status. */
export const providerFailures = new Elysia({ name: "provider-failures" })
  .model({
    ProviderFailure: t.Object({
      code: t.String({ examples: ["rate_limited"] }),
      message: t.String(),
    }),
  })
  // By class: Elysia's own `code` would be the `code` of our error here.
  .onError({ as: "scoped" }, ({ error, status }) =>
    error instanceof ProviderError
      ? status(error.httpStatus, { code: error.code, message: error.message })
      : undefined
  );

/**
 * The responses of a route that calls a provider. Spreading a shared constant into each
 * route instead would lose these statuses from the types the web app reads.
 */
export const withProviderFailures = <const Ok extends string>(ok: Ok) =>
  ({
    200: ok,
    400: "ProviderFailure",
    429: "ProviderFailure",
    502: "ProviderFailure",
    503: "ProviderFailure",
  }) as const;
