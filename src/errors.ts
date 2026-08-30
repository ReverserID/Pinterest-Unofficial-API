/**
 * Error hierarchy for the Pinterest client.
 *
 * Every failure thrown by the SDK is one of these types, so callers can
 * discriminate without string-matching.
 */

/** Base class for all SDK errors. */
export class PinterestError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = new.target.name;
  }
}

/** An HTTP-level failure: network error, non-2xx status, bad content-type. */
export class PinterestHttpError extends PinterestError {
  readonly status: number;
  readonly statusText: string;
  readonly url: string;

  constructor(
    url: string,
    status: number,
    statusText: string,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(
      `${message} (HTTP ${status} ${statusText} — ${url})`,
      options,
    );
    this.status = status;
    this.statusText = statusText;
    this.url = url;
  }
}

/**
 * Pinterest answered with a non-success resource envelope.
 *
 * Covers both:
 *  - `resource_response.status !== "success"` (e.g. `"error"`, `"auth_error"`)
 *  - `resource_response.code !== 0`
 */
export class PinterestResourceError extends PinterestError {
  readonly endpointName: string | undefined;
  readonly code: number | undefined;
  readonly status: string | undefined;
  readonly resourceResponse: unknown;

  constructor(
    message: string,
    resourceResponse: unknown,
    endpointName?: string,
    code?: number,
    status?: string,
  ) {
    super(message);
    this.resourceResponse = resourceResponse;
    this.endpointName = endpointName;
    this.code = code;
    this.status = status;
  }
}

/** CSRF check failed (403 with x-csrftoken missing/stale). Re-bootstrap and retry once. */
export class PinterestCsrfError extends PinterestHttpError {}

/** The session is not authenticated but the endpoint requires it. */
export class PinterestAuthError extends PinterestHttpError {}