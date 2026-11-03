// Builds Messages API server-sent-event bodies for tests. Both the Vitest suite (through a
// mocked `fetch`) and the Playwright suite (through `page.route`) feed these to the real
// Anthropic SDK, so the SDK's own stream parser and accumulator run in every test.

export interface SseOptions {
  /** Final answer text; streamed in chunks of `chunkSize` characters. */
  text: string;
  model?: string;
  chunkSize?: number;
  stopReason?: "end_turn" | "max_tokens" | "refusal";
  refusalCategory?: string | null;
  /** Emit an (empty, display-omitted) thinking block first, as Claude Opus 5.5 does. */
  thinking?: boolean;
  /** Emit a declined partial answer from this model, then a `fallback` block, then `text`. */
  fallbackFrom?: { model: string; partialText: string };
  usage?: { input: number; output: number; cacheRead?: number; cacheWrite?: number };
}

function event(type: string, data: unknown): string {
  return `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
}

export function chunk(text: string, size: number): string[] {
  const parts: string[] = [];
  for (let index = 0; index < text.length; index += size) parts.push(text.slice(index, index + size));
  return parts;
}

export function messageSse(options: SseOptions): string {
  const model = options.model ?? "claude-opus-5-5";
  const usage = options.usage ?? { input: 6400, output: 5200, cacheRead: 0, cacheWrite: 1800 };
  const out: string[] = [];
  let index = 0;

  out.push(
    event("message_start", {
      type: "message_start",
      message: {
        id: "msg_test_0001",
        type: "message",
        role: "assistant",
        model: options.fallbackFrom ? options.fallbackFrom.model : model,
        content: [],
        stop_reason: null,
        stop_sequence: null,
        stop_details: null,
        usage: {
          input_tokens: usage.input,
          output_tokens: 1,
          cache_read_input_tokens: usage.cacheRead ?? 0,
          cache_creation_input_tokens: usage.cacheWrite ?? 0,
        },
      },
    }),
  );

  const textBlock = (text: string) => {
    out.push(event("content_block_start", { type: "content_block_start", index, content_block: { type: "text", text: "" } }));
    for (const part of chunk(text, options.chunkSize ?? 400)) {
      out.push(event("content_block_delta", { type: "content_block_delta", index, delta: { type: "text_delta", text: part } }));
    }
    out.push(event("content_block_stop", { type: "content_block_stop", index }));
    index += 1;
  };

  if (options.thinking ?? true) {
    out.push(
      event("content_block_start", {
        type: "content_block_start",
        index,
        content_block: { type: "thinking", thinking: "", signature: "" },
      }),
    );
    out.push(
      event("content_block_delta", { type: "content_block_delta", index, delta: { type: "signature_delta", signature: "sig_test" } }),
    );
    out.push(event("content_block_stop", { type: "content_block_stop", index }));
    index += 1;
  }

  if (options.fallbackFrom) {
    textBlock(options.fallbackFrom.partialText);
    out.push(
      event("content_block_start", {
        type: "content_block_start",
        index,
        content_block: { type: "fallback", from: { model: options.fallbackFrom.model }, to: { model } },
      }),
    );
    out.push(event("content_block_stop", { type: "content_block_stop", index }));
    index += 1;
  }

  if (options.text) textBlock(options.text);

  const stopReason = options.stopReason ?? "end_turn";
  out.push(
    event("message_delta", {
      type: "message_delta",
      delta: {
        stop_reason: stopReason,
        stop_sequence: null,
        stop_details:
          stopReason === "refusal" ? { type: "refusal", category: options.refusalCategory ?? null, explanation: null } : null,
      },
      usage: { output_tokens: usage.output },
    }),
  );
  out.push(event("message_stop", { type: "message_stop" }));
  return out.join("");
}

export function errorBody(type: string, message: string): string {
  return JSON.stringify({ type: "error", error: { type, message }, request_id: "req_test_0001" });
}
