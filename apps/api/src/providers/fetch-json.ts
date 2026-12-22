import type { TSchema } from "@sinclair/typebox";
import type { TypeCheck } from "@sinclair/typebox/compiler";

import { ProviderError } from "./error";
import type { ProviderErrorCode } from "./error";

const TIMEOUT_MS = 15_000;

const errorCode = (status: number): ProviderErrorCode => {
  switch (status) {
    case 400:
    case 422: {
      return "invalid_request";
    }
    case 401:
    case 403: {
      return "unauthorized";
    }
    case 429: {
      return "rate_limited";
    }
    default: {
      return "unavailable";
    }
  }
};

/** Each follows the provider's name. */
const EXPLANATIONS: Record<ProviderErrorCode, string> = {
  not_configured: "has no API key",
  unauthorized:
    "refused the request. If it takes an API key, the key is wrong or its plan does not include this",
  rate_limited: "has no requests left for us. Try again later",
  invalid_request: "did not accept the request. Check the symbols",
  unavailable: "is having problems",
};

interface FetchJsonOptions {
  headers?: Record<string, string>;
  /** Named in every error. */
  provider: string;
}

/** Reads JSON from a provider and checks its shape. Every failure is a `ProviderError`. */
export const fetchJson = async <T extends TSchema>(
  shape: TypeCheck<T>,
  url: URL,
  { headers, provider }: FetchJsonOptions
) => {
  const path = url.pathname;
  let response: Response;
  let text: string;
  try {
    response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    text = await response.text();
  } catch (error) {
    throw new ProviderError(
      "unavailable",
      `Could not reach ${provider} for ${path}.`,
      { cause: error }
    );
  }
  if (!response.ok) {
    const code = errorCode(response.status);
    console.error(
      `${provider} ${response.status} ${path}: ${text.slice(0, 500)}`
    );
    throw new ProviderError(
      code,
      `${provider} ${EXPLANATIONS[code]} (${path})`
    );
  }

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch (error) {
    throw new ProviderError(
      "unavailable",
      `${provider} sent an unreadable ${path}.`,
      { cause: error }
    );
  }
  if (!shape.Check(body)) {
    const problem = shape.Errors(body).First();
    throw new ProviderError(
      "unavailable",
      `${provider} sent an unexpected ${path}: ${problem?.path ?? ""} ${problem?.message ?? ""}`
    );
  }
  return body;
};
