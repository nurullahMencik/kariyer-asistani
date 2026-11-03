import Anthropic from "@anthropic-ai/sdk";

/** Every failure the UI knows how to explain; each code has a message in the i18n dictionary. */
export type AiErrorCode =
  | "missing_key"
  | "invalid_input"
  | "invalid_key"
  | "permission"
  | "billing"
  | "rate_limited"
  | "overloaded"
  | "server"
  | "network"
  | "timeout"
  | "aborted"
  | "not_found"
  | "bad_request"
  | "refusal"
  | "truncated"
  | "invalid_output"
  | "unknown";

export class AiError extends Error {
  readonly code: AiErrorCode;
  readonly status: number | undefined;
  readonly retryAfterSeconds: number | undefined;
  readonly requestId: string | undefined;

  constructor(
    code: AiErrorCode,
    options: { message?: string; status?: number; retryAfterSeconds?: number; requestId?: string; cause?: unknown } = {},
  ) {
    super(options.message ?? code, { cause: options.cause });
    this.name = "AiError";
    this.code = code;
    this.status = options.status;
    this.retryAfterSeconds = options.retryAfterSeconds;
    this.requestId = options.requestId;
  }
}

function retryAfter(headers: Headers | undefined): number | undefined {
  const value = headers?.get("retry-after");
  if (!value) return undefined;
  const seconds = Number(value);
  return Number.isFinite(seconds) && seconds >= 0 ? Math.ceil(seconds) : undefined;
}

/**
 * Maps SDK exceptions to AiError, most specific class first (retryable 429/5xx/network
 * failures are kept apart from the 4xx ones the user has to fix).
 */
export function toAiError(error: unknown): AiError {
  if (error instanceof AiError) return error;

  if (error instanceof Anthropic.APIUserAbortError) return new AiError("aborted", { cause: error });
  if (error instanceof Anthropic.APIConnectionTimeoutError) return new AiError("timeout", { cause: error });
  if (error instanceof Anthropic.APIConnectionError) return new AiError("network", { cause: error });

  if (error instanceof Anthropic.APIError) {
    const base = {
      status: error.status,
      requestId: error.requestID ?? undefined,
      message: error.message,
      cause: error,
    };
    if (error instanceof Anthropic.AuthenticationError) return new AiError("invalid_key", base);
    if (error instanceof Anthropic.PermissionDeniedError) return new AiError("permission", base);
    if (error instanceof Anthropic.NotFoundError) return new AiError("not_found", base);
    if (error instanceof Anthropic.RateLimitError) {
      return new AiError("rate_limited", { ...base, retryAfterSeconds: retryAfter(error.headers) });
    }
    if (error instanceof Anthropic.BadRequestError) return new AiError("bad_request", base);
    if (error.status === 402) return new AiError("billing", base);
    if (error.status === 529) return new AiError("overloaded", base);
    if (error instanceof Anthropic.InternalServerError) return new AiError("server", base);
    return new AiError("unknown", base);
  }

  if (error instanceof DOMException && error.name === "AbortError") return new AiError("aborted", { cause: error });
  return new AiError("unknown", { message: error instanceof Error ? error.message : String(error), cause: error });
}
