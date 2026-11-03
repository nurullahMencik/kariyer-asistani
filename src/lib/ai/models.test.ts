import { describe, expect, it } from "vitest";
import { defaultModel, estimateCostUsd, modelInfo } from "./models";

describe("models", () => {
  it("defaults to Claude Opus 5.5 and honours a valid build-time override", () => {
    expect(defaultModel(undefined)).toBe("claude-opus-5-5");
    expect(defaultModel("claude-sonnet-5-5")).toBe("claude-sonnet-5-5");
    expect(defaultModel("gpt-whatever")).toBe("claude-opus-5-5");
  });

  it("prices a request from its usage block, including cache reads and writes", () => {
    const cost = estimateCostUsd("claude-opus-5-5", {
      inputTokens: 1_000_000,
      outputTokens: 100_000,
      cacheReadTokens: 1_000_000,
      cacheWriteTokens: 1_000_000,
    });
    // $4 input + $2 output + $0.40 cache read + $5 cache write
    expect(cost).toBeCloseTo(11.4, 5);
  });

  it("only offers server-side fallbacks where the model supports them", () => {
    expect(modelInfo("claude-opus-5-5").serverFallback).toBe(true);
    expect(modelInfo("claude-haiku-5-5").serverFallback).toBe(false);
  });
});
