import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it } from "vitest";
import { AiError, toAiError } from "./errors";
import { finalText } from "./usage";

const headers = (values: Record<string, string> = {}) => new Headers({ "request-id": "req_x", ...values });
const apiError = (status: number, extra: Record<string, string> = {}) =>
  Anthropic.APIError.generate(status, { type: "error", error: { type: "x", message: "m" } }, "m", headers(extra));

describe("toAiError", () => {
  it.each([
    [401, "invalid_key"],
    [402, "billing"],
    [403, "permission"],
    [404, "not_found"],
    [400, "bad_request"],
    [429, "rate_limited"],
    [500, "server"],
    [503, "server"],
    [529, "overloaded"],
    [418, "unknown"],
  ] as const)("maps HTTP %i to %s", (status, code) => {
    const mapped = toAiError(apiError(status));
    expect(mapped.code).toBe(code);
    expect(mapped.status).toBe(status);
    expect(mapped.requestId).toBe("req_x");
  });

  it("reads retry-after on rate limits", () => {
    expect(toAiError(apiError(429, { "retry-after": "12" })).retryAfterSeconds).toBe(12);
    expect(toAiError(apiError(429, { "retry-after": "soon" })).retryAfterSeconds).toBeUndefined();
  });

  it("maps connection problems, timeouts and cancellations", () => {
    expect(toAiError(new Anthropic.APIConnectionError({ message: "offline" })).code).toBe("network");
    expect(toAiError(new Anthropic.APIConnectionTimeoutError()).code).toBe("timeout");
    expect(toAiError(new Anthropic.APIUserAbortError()).code).toBe("aborted");
    expect(toAiError(new DOMException("Aborted", "AbortError")).code).toBe("aborted");
  });

  it("passes AiError through and wraps anything else as unknown", () => {
    const original = new AiError("refusal");
    expect(toAiError(original)).toBe(original);
    expect(toAiError(new Error("boom"))).toMatchObject({ code: "unknown", message: "boom" });
    expect(toAiError("weird")).toMatchObject({ code: "unknown", message: "weird" });
  });
});

describe("finalText", () => {
  it("keeps only the text after the last fallback block", () => {
    const content = [
      { type: "thinking", thinking: "", signature: "s" },
      { type: "text", text: "declined part", citations: null },
      { type: "fallback", from: { model: "claude-opus-5-5" }, to: { model: "claude-opus-5" } },
      { type: "text", text: "final ", citations: null },
      { type: "text", text: "answer", citations: null },
    ] as unknown as Anthropic.Beta.Messages.BetaContentBlock[];
    expect(finalText(content)).toBe("final answer");
  });
});
