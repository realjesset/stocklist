const HTTP_STATUS = {
  not_configured: 503,
  // The provider refused our key. That is not the caller's 401.
  unauthorized: 502,
  rate_limited: 429,
  invalid_request: 400,
  unavailable: 502,
} as const;

export type ProviderErrorCode = keyof typeof HTTP_STATUS;

/** The one error a provider plugin throws. Its message is shown to API callers. */
export class ProviderError extends Error {
  readonly code: ProviderErrorCode;
  readonly httpStatus: (typeof HTTP_STATUS)[ProviderErrorCode];

  constructor(
    code: ProviderErrorCode,
    message: string,
    options?: ErrorOptions
  ) {
    super(message, options);
    this.name = "ProviderError";
    this.code = code;
    this.httpStatus = HTTP_STATUS[code];
  }
}
