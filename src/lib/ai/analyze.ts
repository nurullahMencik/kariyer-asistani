import type Anthropic from "@anthropic-ai/sdk";
import { toStructuredOutputSchema } from "./json-schema";
import { fallbackParams } from "./client";
import { AiError, toAiError } from "./errors";
import type { ModelId, TokenUsage } from "./models";
import { progressFromPartialJson, type AnalysisProgress } from "./progress";
import { ANALYSIS_SYSTEM_PROMPT, buildAnalysisMessages, cachedSystem } from "./prompts";
import { AnalysisSchema, AnalyzeInputSchema, type Analysis, type AnalyzeInput } from "./schemas";
import { finalText, usageFrom } from "./usage";

/**
 * Output budget for one analysis. Thinking counts toward max_tokens, so this leaves room
 * for adaptive thinking at medium effort plus a ~6-8k token JSON answer, and caps the
 * worst-case cost of a single request (16k output tokens = $0.32 on Claude Opus 5.5).
 */
export const ANALYSIS_MAX_TOKENS = 16_000;
/** Claude Opus 5.5 and Claude Haiku 5.5 default to medium; set explicitly so every model behaves alike. */
export const ANALYSIS_EFFORT = "medium" as const;

// Structured outputs: the API constrains the answer to this JSON schema (generated from the
// Zod schema, enums enforced). There is deliberately no auto-parse hook: we validate with
// Zod ourselves, after handling refusals, max_tokens and fallback blocks.
export const ANALYSIS_FORMAT: Anthropic.Beta.Messages.BetaJSONOutputFormat = {
  type: "json_schema",
  schema: toStructuredOutputSchema(AnalysisSchema),
};

export interface AnalysisRunResult {
  analysis: Analysis;
  usage: TokenUsage;
  /** The model that produced the answer (differs from the requested one after a fallback). */
  servedModel: string;
}

export function buildAnalysisRequest(input: AnalyzeInput, model: ModelId) {
  const parsed = AnalyzeInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new AiError("invalid_input", { message: parsed.error.issues.map((issue) => issue.message).join(", ") });
  }
  return {
    model,
    max_tokens: ANALYSIS_MAX_TOKENS,
    system: cachedSystem(ANALYSIS_SYSTEM_PROMPT),
    messages: buildAnalysisMessages(parsed.data),
    thinking: { type: "adaptive" as const },
    output_config: { effort: ANALYSIS_EFFORT, format: ANALYSIS_FORMAT },
    ...fallbackParams(model),
  } satisfies Anthropic.Beta.Messages.MessageCreateParams;
}

/** Parses and validates the final JSON text with Zod. */
export function parseAnalysis(json: string): Analysis {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch (cause) {
    throw new AiError("invalid_output", { message: "The answer was not valid JSON.", cause });
  }
  const result = AnalysisSchema.safeParse(data);
  if (!result.success) {
    throw new AiError("invalid_output", {
      message: result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; "),
      cause: result.error,
    });
  }
  return result.data;
}

export async function runAnalysis(params: {
  client: Anthropic;
  input: AnalyzeInput;
  model: ModelId;
  signal?: AbortSignal;
  onProgress?: (progress: AnalysisProgress) => void;
}): Promise<AnalysisRunResult> {
  const request = buildAnalysisRequest(params.input, params.model);
  const report = params.onProgress ?? (() => {});
  report({ stage: "connecting", questions: 0, percent: 2 });

  try {
    const stream = params.client.beta.messages.stream(request, { signal: params.signal });
    let partial = "";
    let lastPercent = 0;
    for await (const event of stream) {
      if (event.type === "message_start") {
        report({ stage: "thinking", questions: 0, percent: 8 });
      } else if (event.type === "content_block_start" && event.content_block.type === "fallback") {
        // A declined partial answer is discarded; the fallback model starts over.
        partial = "";
      } else if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        partial += event.delta.text;
        const progress = progressFromPartialJson(partial);
        if (progress.percent !== lastPercent) {
          lastPercent = progress.percent;
          report(progress);
        }
      }
    }

    const message = await stream.finalMessage();
    if (message.stop_reason === "refusal") {
      throw new AiError("refusal", { message: message.stop_details?.category ?? "refusal" });
    }
    if (message.stop_reason === "max_tokens") {
      throw new AiError("truncated", { message: "The answer hit max_tokens before it was complete." });
    }
    report({ stage: "validating", questions: 10, percent: 98 });
    const analysis = parseAnalysis(finalText(message.content));
    return { analysis, usage: usageFrom(message.usage), servedModel: message.model };
  } catch (error) {
    throw toAiError(error);
  }
}
