// Models offered in the "use your own key" dialog. Prices are USD per million tokens
// (Anthropic first-party API list prices, checked 2026-11). Cache writes (5 min TTL)
// cost 1.25x input, cache reads 0.1x input.

export type ModelId = "claude-opus-5-5" | "claude-sonnet-5-5" | "claude-haiku-5-5";

export interface ModelInfo {
  id: ModelId;
  label: string;
  inputPerMTok: number;
  outputPerMTok: number;
  /** Server-side refusal fallback (`fallbacks: "default"`) is available for this model. */
  serverFallback: boolean;
}

export const MODELS: readonly ModelInfo[] = [
  { id: "claude-opus-5-5", label: "Claude Opus 5.5", inputPerMTok: 4, outputPerMTok: 20, serverFallback: true },
  { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5", inputPerMTok: 2, outputPerMTok: 10, serverFallback: true },
  // Claude Haiku 5.5 has no server-side fallback: the parameter must not be sent.
  { id: "claude-haiku-5-5", label: "Claude Haiku 5.5", inputPerMTok: 0.1, outputPerMTok: 0.5, serverFallback: false },
] as const;

export const FALLBACK_DEFAULT_MODEL: ModelId = "claude-opus-5-5";

export function isModelId(value: unknown): value is ModelId {
  return MODELS.some((model) => model.id === value);
}

/** Build-time default (`NEXT_PUBLIC_CLAUDE_MODEL`), falling back to Claude Opus 5.5. */
export function defaultModel(envValue: string | undefined = process.env.NEXT_PUBLIC_CLAUDE_MODEL): ModelId {
  return isModelId(envValue) ? envValue : FALLBACK_DEFAULT_MODEL;
}

export function modelInfo(id: ModelId): ModelInfo {
  return MODELS.find((model) => model.id === id) ?? MODELS[0]!;
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
}

/** Cost of one request in USD from the `usage` block of the final message. */
export function estimateCostUsd(model: ModelId, usage: TokenUsage): number {
  const info = modelInfo(model);
  const perToken = (perMTok: number) => perMTok / 1_000_000;
  return (
    usage.inputTokens * perToken(info.inputPerMTok) +
    usage.cacheWriteTokens * perToken(info.inputPerMTok) * 1.25 +
    usage.cacheReadTokens * perToken(info.inputPerMTok) * 0.1 +
    usage.outputTokens * perToken(info.outputPerMTok)
  );
}
