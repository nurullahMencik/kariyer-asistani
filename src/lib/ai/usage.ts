import type Anthropic from "@anthropic-ai/sdk";
import type { TokenUsage } from "./models";

export function usageFrom(usage: Anthropic.Beta.Messages.BetaUsage): TokenUsage {
  return {
    inputTokens: usage.input_tokens,
    outputTokens: usage.output_tokens,
    cacheReadTokens: usage.cache_read_input_tokens ?? 0,
    cacheWriteTokens: usage.cache_creation_input_tokens ?? 0,
  };
}

/**
 * Text of the final answer. With a server-side fallback, a stream can carry the declined
 * model's partial output, then a `fallback` block, then the fallback model's answer:
 * only the text after the last `fallback` block belongs to the answer.
 */
export function finalText(content: Anthropic.Beta.Messages.BetaContentBlock[]): string {
  let start = 0;
  content.forEach((block, index) => {
    if (block.type === "fallback") start = index + 1;
  });
  return content
    .slice(start)
    .map((block) => (block.type === "text" ? block.text : ""))
    .join("");
}
