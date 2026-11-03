import type Anthropic from "@anthropic-ai/sdk";
import { fallbackParams } from "./client";
import { AiError, toAiError } from "./errors";
import type { ModelId, TokenUsage } from "./models";
import { COVER_LETTER_SYSTEM_PROMPT, buildCoverLetterMessages, cachedSystem } from "./prompts";
import { CoverLetterInputSchema, type CoverLetterInput } from "./schemas";
import { finalText, usageFrom } from "./usage";

/** A long letter is ~450 words (~900 Turkish tokens); the rest is headroom for low-effort thinking. */
export const LETTER_MAX_TOKENS = 4_000;
/** Writing a letter from a given brief does not need deep reasoning; low effort keeps time-to-first-token short. */
export const LETTER_EFFORT = "low" as const;

export interface LetterRunResult {
  text: string;
  usage: TokenUsage;
  servedModel: string;
  /** True when the letter hit max_tokens; the text is kept but may end mid-sentence. */
  truncated: boolean;
}

export function buildCoverLetterRequest(input: CoverLetterInput, model: ModelId) {
  const parsed = CoverLetterInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new AiError("invalid_input", { message: parsed.error.issues.map((issue) => issue.message).join(", ") });
  }
  return {
    model,
    max_tokens: LETTER_MAX_TOKENS,
    system: cachedSystem(COVER_LETTER_SYSTEM_PROMPT),
    messages: buildCoverLetterMessages(parsed.data),
    thinking: { type: "adaptive" as const },
    output_config: { effort: LETTER_EFFORT },
    ...fallbackParams(model),
  } satisfies Anthropic.Beta.Messages.MessageCreateParams;
}

/** Streams the letter token by token through `onText`; resolves with the final text and usage. */
export async function streamCoverLetter(params: {
  client: Anthropic;
  input: CoverLetterInput;
  model: ModelId;
  signal?: AbortSignal;
  /** Called with each text delta as it arrives. */
  onText: (delta: string) => void;
  /** Called when a server-side fallback discards the partial text streamed so far. */
  onReset?: () => void;
  /** Called once the model starts writing (after its thinking). */
  onWriting?: () => void;
}): Promise<LetterRunResult> {
  const request = buildCoverLetterRequest(params.input, params.model);
  try {
    const stream = params.client.beta.messages.stream(request, { signal: params.signal });
    let writing = false;
    for await (const event of stream) {
      if (event.type === "content_block_start" && event.content_block.type === "fallback") {
        writing = false;
        params.onReset?.();
      } else if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        if (!writing) {
          writing = true;
          params.onWriting?.();
        }
        params.onText(event.delta.text);
      }
    }
    const message = await stream.finalMessage();
    if (message.stop_reason === "refusal") {
      throw new AiError("refusal", { message: message.stop_details?.category ?? "refusal" });
    }
    const text = finalText(message.content).trim();
    if (!text) throw new AiError("invalid_output", { message: "The model returned an empty letter." });
    return {
      text,
      usage: usageFrom(message.usage),
      servedModel: message.model,
      truncated: message.stop_reason === "max_tokens",
    };
  } catch (error) {
    throw toAiError(error);
  }
}
