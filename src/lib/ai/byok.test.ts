// The "bring your own key" flow, end to end below the UI: the real Anthropic SDK runs
// against a mocked transport (`fetch`), so request building, SSE parsing, the SDK's error
// classes and our Zod validation are all exercised. No network, no API key.
import { describe, expect, it, vi } from "vitest";
import { demoTr } from "@/data/demo/tr";
import { errorBody, messageSse } from "../../../test/support/anthropic-sse";
import { runAnalysis } from "./analyze";
import { createClaudeClient } from "./client";
import { streamCoverLetter } from "./cover-letter";
import { AiError } from "./errors";
import type { AnalysisProgress } from "./progress";

const KEY = "sk-ant-api03-test-key-0000000000000000000000";
const input = { cvText: demoTr.cvText, jobText: demoTr.jobText, locale: "tr" as const };
const ANALYSIS_JSON = JSON.stringify(demoTr.analysis);

type Call = { url: string; init: RequestInit; body: Record<string, unknown>; headers: Headers };

function mockFetch(respond: (call: Call, attempt: number) => Response | Promise<Response>) {
  const calls: Call[] = [];
  const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const call: Call = {
      url: String(url),
      init: init ?? {},
      body: JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>,
      headers: new Headers(init?.headers),
    };
    calls.push(call);
    return respond(call, calls.length);
  });
  return { fetch: fetchMock as unknown as typeof fetch, calls };
}

const sse = (body: string) => new Response(body, { status: 200, headers: { "content-type": "text/event-stream" } });
const jsonError = (status: number, type: string, message: string, headers: Record<string, string> = {}) =>
  new Response(errorBody(type, message), {
    status,
    headers: { "content-type": "application/json", "request-id": "req_test_0001", ...headers },
  });

function client(fetchImpl: typeof fetch, maxRetries = 0) {
  return createClaudeClient(KEY, { fetch: fetchImpl, maxRetries });
}

async function expectAiError(promise: Promise<unknown>, code: AiError["code"]): Promise<AiError> {
  const error = await promise.then(
    () => null,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(AiError);
  expect((error as AiError).code).toBe(code);
  return error as AiError;
}

describe("runAnalysis (BYOK)", () => {
  it("streams a structured analysis, reports progress and validates it", async () => {
    const { fetch, calls } = mockFetch(() => sse(messageSse({ text: ANALYSIS_JSON, chunkSize: 300 })));
    const progress: AnalysisProgress[] = [];

    const result = await runAnalysis({ client: client(fetch), input, model: "claude-opus-5-5", onProgress: (p) => progress.push(p) });

    expect(result.analysis).toEqual(demoTr.analysis);
    expect(result.servedModel).toBe("claude-opus-5-5");
    expect(result.usage).toEqual({ inputTokens: 6400, outputTokens: 5200, cacheReadTokens: 0, cacheWriteTokens: 1800 });

    // Progress goes forward through the stages and ends validated.
    const stages = progress.map((p) => p.stage);
    expect(stages[0]).toBe("connecting");
    expect(stages).toContain("thinking");
    expect(stages).toContain("interview");
    expect(stages.at(-1)).toBe("validating");
    progress.reduce((last, p) => (expect(p.percent).toBeGreaterThanOrEqual(last), p.percent), 0);

    // One request, straight to the Anthropic API, with the browser-access header.
    expect(calls).toHaveLength(1);
    const [call] = calls;
    expect(call!.url).toMatch(/^https:\/\/api\.anthropic\.com\/v1\/messages/);
    // SDK 1.x sends the API key as a bearer token.
    expect(call!.headers.get("authorization")).toBe(`Bearer ${KEY}`);
    expect(call!.headers.get("anthropic-dangerous-direct-browser-access")).toBe("true");
    expect(call!.headers.get("anthropic-beta")).toBe("server-side-fallback-2026-07-01");

    const body = call!.body;
    expect(body.model).toBe("claude-opus-5-5");
    expect(body.stream).toBe(true);
    expect(body.max_tokens).toBe(16_000);
    expect(body.fallbacks).toBe("default");
    expect(body.thinking).toEqual({ type: "adaptive" });
    expect(body).not.toHaveProperty("temperature");
    expect(body.output_config).toMatchObject({ effort: "medium", format: { type: "json_schema" } });
    expect(body.system).toEqual([expect.objectContaining({ cache_control: { type: "ephemeral" } })]);
    const content = (body.messages as Array<{ content: Array<{ text: string }> }>)[0]!.content;
    expect(content[0]!.text.startsWith("<cv_document>\nELİF KAYA")).toBe(true);
  });

  it("sends no fallback parameter for Claude Haiku 5.5, which has no server-side fallback", async () => {
    const { fetch, calls } = mockFetch(() => sse(messageSse({ text: ANALYSIS_JSON, model: "claude-haiku-5-5" })));
    await runAnalysis({ client: client(fetch), input, model: "claude-haiku-5-5" });
    expect(calls[0]!.body).not.toHaveProperty("fallbacks");
    expect(calls[0]!.headers.get("anthropic-beta")).toBeNull();
  });

  it("discards a declined partial answer when a server-side fallback takes over", async () => {
    const { fetch } = mockFetch(() =>
      sse(
        messageSse({
          text: ANALYSIS_JSON,
          model: "claude-opus-5",
          fallbackFrom: { model: "claude-opus-5-5", partialText: '{"candidateName":"Eli' },
        }),
      ),
    );
    const result = await runAnalysis({ client: client(fetch), input, model: "claude-opus-5-5" });
    expect(result.analysis.overallScore).toBe(77);
    expect(result.servedModel).toBe("claude-opus-5");
  });

  it("maps 401 to invalid_key", async () => {
    const { fetch } = mockFetch(() => jsonError(401, "authentication_error", "invalid x-api-key"));
    const error = await expectAiError(runAnalysis({ client: client(fetch), input, model: "claude-opus-5-5" }), "invalid_key");
    expect(error.status).toBe(401);
    expect(error.requestId).toBe("req_test_0001");
  });

  it("maps 429 to rate_limited with the retry-after hint, after the SDK's own retries", async () => {
    const { fetch, calls } = mockFetch(() =>
      jsonError(429, "rate_limit_error", "Number of request tokens has exceeded your rate limit", {
        "retry-after": "20",
        "retry-after-ms": "5",
      }),
    );
    const error = await expectAiError(
      runAnalysis({ client: client(fetch, 2), input, model: "claude-opus-5-5" }),
      "rate_limited",
    );
    expect(error.retryAfterSeconds).toBe(20);
    expect(calls).toHaveLength(3); // first try + 2 retries
  });

  it("maps a network failure to network", async () => {
    const { fetch } = mockFetch(() => {
      throw new TypeError("Failed to fetch");
    });
    await expectAiError(runAnalysis({ client: client(fetch), input, model: "claude-opus-5-5" }), "network");
  });

  it.each([
    [529, "overloaded_error", "overloaded"],
    [500, "api_error", "server"],
    [403, "permission_error", "permission"],
    [404, "not_found_error", "not_found"],
    [400, "invalid_request_error", "bad_request"],
  ] as const)("maps HTTP %i to %s", async (status, type, code) => {
    const { fetch } = mockFetch(() => jsonError(status, type, "test"));
    await expectAiError(runAnalysis({ client: client(fetch), input, model: "claude-opus-5-5" }), code);
  });

  it("reports a refusal instead of parsing partial output", async () => {
    const { fetch } = mockFetch(() => sse(messageSse({ text: "", stopReason: "refusal", refusalCategory: "cyber" })));
    await expectAiError(runAnalysis({ client: client(fetch), input, model: "claude-opus-5-5" }), "refusal");
  });

  it("reports a truncated answer (max_tokens)", async () => {
    const { fetch } = mockFetch(() => sse(messageSse({ text: ANALYSIS_JSON.slice(0, 900), stopReason: "max_tokens" })));
    await expectAiError(runAnalysis({ client: client(fetch), input, model: "claude-opus-5-5" }), "truncated");
  });

  it("rejects output that is not valid JSON or fails the Zod schema", async () => {
    const broken = mockFetch(() => sse(messageSse({ text: "{not json" })));
    await expectAiError(runAnalysis({ client: client(broken.fetch), input, model: "claude-opus-5-5" }), "invalid_output");

    const invalid = { ...demoTr.analysis, overallScore: 140 };
    const outOfRange = mockFetch(() => sse(messageSse({ text: JSON.stringify(invalid) })));
    const error = await expectAiError(
      runAnalysis({ client: client(outOfRange.fetch), input, model: "claude-opus-5-5" }),
      "invalid_output",
    );
    expect(error.message).toContain("overallScore");
  });

  it("validates the input before any request is made", async () => {
    const { fetch, calls } = mockFetch(() => sse(messageSse({ text: ANALYSIS_JSON })));
    await expectAiError(
      runAnalysis({ client: client(fetch), input: { ...input, cvText: "çok kısa" }, model: "claude-opus-5-5" }),
      "invalid_input",
    );
    expect(calls).toHaveLength(0);
  });

  it("can be cancelled", async () => {
    const controller = new AbortController();
    const { fetch } = mockFetch(
      (call) =>
        new Promise<Response>((_resolve, reject) => {
          call.init.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
        }),
    );
    const pending = runAnalysis({ client: client(fetch), input, model: "claude-opus-5-5", signal: controller.signal });
    setTimeout(() => controller.abort(), 10);
    await expectAiError(pending, "aborted");
  });
});

describe("streamCoverLetter (BYOK)", () => {
  const letterInput = {
    cvText: demoTr.cvText,
    jobText: demoTr.jobText,
    options: { tone: "formal" as const, length: "medium" as const, language: "tr" as const },
  };

  it("streams the letter token by token", async () => {
    const letter = demoTr.letters.formal;
    const { fetch, calls } = mockFetch(() => sse(messageSse({ text: letter, chunkSize: 12 })));
    const deltas: string[] = [];
    const onWriting = vi.fn();

    const result = await streamCoverLetter({
      client: client(fetch),
      input: letterInput,
      model: "claude-opus-5-5",
      onText: (delta) => deltas.push(delta),
      onWriting,
    });

    expect(deltas.length).toBeGreaterThan(50);
    expect(deltas.join("")).toBe(letter);
    expect(onWriting).toHaveBeenCalledTimes(1);
    expect(result.text).toBe(letter);
    expect(result.truncated).toBe(false);

    const body = calls[0]!.body;
    expect(body.max_tokens).toBe(4_000);
    expect(body.output_config).toEqual({ effort: "low" });
    const [documents, task] = (body.messages as Array<{ content: Array<{ text: string; cache_control?: unknown }> }>)[0]!.content;
    expect(documents!.cache_control).toEqual({ type: "ephemeral" });
    expect(task!.text).toContain("Tone: formal");
  });

  it("flags a letter cut off by max_tokens but keeps the text", async () => {
    const { fetch } = mockFetch(() => sse(messageSse({ text: "Sayın İşe Alım Ekibi,\n\nGünde", stopReason: "max_tokens" })));
    const result = await streamCoverLetter({ client: client(fetch), input: letterInput, model: "claude-opus-5-5", onText: () => {} });
    expect(result.truncated).toBe(true);
    expect(result.text).toContain("Sayın");
  });

  it("resets the streamed text when a fallback model takes over", async () => {
    const { fetch } = mockFetch(() =>
      sse(messageSse({ text: "Merhaba!", fallbackFrom: { model: "claude-opus-5-5", partialText: "Yarım" } })),
    );
    let shown = "";
    const result = await streamCoverLetter({
      client: client(fetch),
      input: letterInput,
      model: "claude-opus-5-5",
      onText: (delta) => (shown += delta),
      onReset: () => (shown = ""),
    });
    expect(shown).toBe("Merhaba!");
    expect(result.text).toBe("Merhaba!");
  });

  it("maps 401, 429 and network errors", async () => {
    const unauthorized = mockFetch(() => jsonError(401, "authentication_error", "invalid x-api-key"));
    await expectAiError(
      streamCoverLetter({ client: client(unauthorized.fetch), input: letterInput, model: "claude-opus-5-5", onText: () => {} }),
      "invalid_key",
    );
    const limited = mockFetch(() => jsonError(429, "rate_limit_error", "slow down", { "retry-after": "3" }));
    await expectAiError(
      streamCoverLetter({ client: client(limited.fetch), input: letterInput, model: "claude-opus-5-5", onText: () => {} }),
      "rate_limited",
    );
    const offline = mockFetch(() => {
      throw new TypeError("NetworkError when attempting to fetch resource.");
    });
    await expectAiError(
      streamCoverLetter({ client: client(offline.fetch), input: letterInput, model: "claude-opus-5-5", onText: () => {} }),
      "network",
    );
  });
});
