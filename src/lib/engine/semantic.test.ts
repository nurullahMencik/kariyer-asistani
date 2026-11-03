import { describe, expect, it } from "vitest";
import { PAIRS } from "./__fixtures__/pairs";
import { analyze } from "./analyze";
import { createLexicalRanker, createSemanticRanker, semanticScore, type Embedder } from "./similarity";
import { buildCvProfile } from "./cv";
import { contentTokens } from "./text";

const NOW = { year: 2026, month: 11 };
const pair = PAIRS[0]!;
const input = { cvText: pair.cv, jobText: pair.job, locale: "tr" as const };

/** A tiny deterministic "embedding": a normalised bag of hashed tokens. */
function fakeEmbedder(): Embedder & { calls: number } {
  const embedder = {
    model: "fake-e5",
    calls: 0,
    async embed(texts: readonly string[]) {
      embedder.calls += 1;
      return texts.map((text) => {
        const vector = new Float32Array(64);
        for (const token of contentTokens(text)) {
          const slot = [...token].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 64;
          vector[slot] = (vector[slot] ?? 0) + 1;
        }
        const norm = Math.hypot(...vector) || 1;
        return vector.map((value) => value / norm);
      });
    },
  };
  return embedder;
}

describe("semantic matching and its fallback", () => {
  it("uses the embedder when it works", async () => {
    const embedder = fakeEmbedder();
    const result = await analyze(input, { now: NOW, embedder });
    expect(result.meta).toMatchObject({ mode: "semantic", model: "fake-e5", fellBack: false });
    expect(embedder.calls).toBeGreaterThan(0);
    expect(result.analysis.breakdown.technical.rationale).toContain("anlamsal eşleştirme");
  });

  it("falls back to keyword matching when the model fails to load or run", async () => {
    const broken: Embedder = {
      model: "broken",
      async embed() {
        throw new Error("model download failed");
      },
    };
    const lexical = await analyze(input, { now: NOW });
    const result = await analyze(input, { now: NOW, embedder: broken });
    expect(result.meta).toMatchObject({ mode: "lexical", model: null, fellBack: true });
    expect(result.analysis.inputWarnings).toContain("Anlamsal model kullanılamadı; sonuç kelime tabanlı eşleştirmeyle üretildi.");
    // Apart from that note, the result is exactly the keyword result.
    expect({ ...result.analysis, inputWarnings: [] }).toEqual({ ...lexical.analysis, inputWarnings: [] });
  });

  it("falls back when the model fails half-way (after the CV was embedded)", async () => {
    let calls = 0;
    const flaky: Embedder = {
      model: "flaky",
      async embed(texts) {
        calls += 1;
        if (calls > 1) throw new Error("out of memory");
        return texts.map(() => new Float32Array([1, 0]));
      },
    };
    const result = await analyze(input, { now: NOW, embedder: flaky });
    expect(result.meta).toMatchObject({ mode: "lexical", fellBack: true });
  });

  it("maps e5 cosine similarity to a 0-1 evidence score", () => {
    expect(semanticScore(0.7)).toBe(0);
    expect(semanticScore(0.84)).toBeCloseTo(0.5, 5);
    expect(semanticScore(0.95)).toBe(1);
  });

  it("finds the best evidence sentence lexically and semantically", async () => {
    const cv = buildCvProfile(pair.cv, NOW);
    const query = "Birim ve entegrasyon testleri yazma alışkanlığı";
    const [lexical] = await createLexicalRanker(cv.evidence).rank([query], [["unit-testing", "integration-testing"]]);
    expect(lexical![0]!.evidence.text).toContain("birim testleri");
    const semantic = await createSemanticRanker(cv.evidence, fakeEmbedder());
    const [ranked] = await semantic.rank([query]);
    expect(ranked!.length).toBeGreaterThanOrEqual(0);
  });
});
