import Anthropic from "@anthropic-ai/sdk";
import type { ModelId } from "./models";
import { modelInfo } from "./models";

export interface ClaudeClientOverrides {
  /** Injected in tests so the real SDK runs against a mocked transport. */
  fetch?: typeof fetch;
  maxRetries?: number;
  timeout?: number;
}

/**
 * Browser-side Anthropic client for the "bring your own key" mode.
 *
 * There is no backend: the visitor's key goes straight from this tab to
 * api.anthropic.com. `dangerouslyAllowBrowser` makes the SDK send the
 * `anthropic-dangerous-direct-browser-access` header that the API requires for
 * CORS requests. That is acceptable here only because the key belongs to the
 * person using the page and never leaves their browser (see README, "Neden BYOK").
 */
export function createClaudeClient(apiKey: string, overrides: ClaudeClientOverrides = {}): Anthropic {
  return new Anthropic({
    apiKey,
    baseURL: "https://api.anthropic.com",
    dangerouslyAllowBrowser: true,
    maxRetries: overrides.maxRetries ?? 2,
    timeout: overrides.timeout ?? 5 * 60_000,
    ...(overrides.fetch ? { fetch: overrides.fetch } : {}),
  });
}

export const SERVER_FALLBACK_BETA = "server-side-fallback-2026-07-01";

/**
 * Opt into server-side refusal fallbacks where the model supports them: if a safety
 * classifier declines (a false positive is possible on any text), the API retries on
 * the model Anthropic recommends for that refusal category instead of failing.
 */
export function fallbackParams(model: ModelId): { betas?: string[]; fallbacks?: "default" } {
  return modelInfo(model).serverFallback ? { betas: [SERVER_FALLBACK_BETA], fallbacks: "default" } : {};
}
