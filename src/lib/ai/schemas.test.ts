import { describe, expect, it } from "vitest";
import { demoEn } from "@/data/demo/en";
import { demoTr } from "@/data/demo/tr";
import { CV_MAX_CHARS, JOB_MAX_CHARS } from "@/lib/input";
import { ANALYSIS_FORMAT } from "./analyze";
import {
  AnalysisSchema,
  AnalyzeInputSchema,
  ApiKeySchema,
  CoverLetterInputSchema,
  CoverLetterOptionsSchema,
  type Analysis,
} from "./schemas";

const valid = (): Analysis => structuredClone(demoTr.analysis);

describe("AnalysisSchema", () => {
  it.each([demoTr, demoEn])("accepts the prepared demo result ($locale)", (bundle) => {
    expect(AnalysisSchema.safeParse(bundle.analysis).success).toBe(true);
  });

  it("rejects scores outside 0-100 and non-integers", () => {
    for (const score of [101, -1, 77.5]) {
      const data = valid();
      data.overallScore = score;
      expect(AnalysisSchema.safeParse(data).success, String(score)).toBe(false);
    }
    const data = valid();
    data.breakdown.language.score = 140;
    expect(AnalysisSchema.safeParse(data).success).toBe(false);
  });

  it("rejects unknown enum values", () => {
    const data = valid() as unknown as { missingSkills: Array<{ impact: string }> };
    data.missingSkills[0]!.impact = "huge";
    expect(AnalysisSchema.safeParse(data).success).toBe(false);
  });

  it("rejects a missing section and empty strings", () => {
    const { interviewQuestions: _drop, ...withoutQuestions } = valid();
    expect(AnalysisSchema.safeParse(withoutQuestions).success).toBe(false);
    const data = valid();
    data.verdict = "   ";
    expect(AnalysisSchema.safeParse(data).success).toBe(false);
  });

  it("strips unknown keys instead of passing them through", () => {
    const parsed = AnalysisSchema.parse({ ...valid(), injected: "<script>" });
    expect(parsed).not.toHaveProperty("injected");
  });
});

describe("structured output JSON schema", () => {
  const schema = ANALYSIS_FORMAT.schema as Record<string, unknown>;
  const walk = (node: unknown, visit: (node: Record<string, unknown>) => void) => {
    if (Array.isArray(node)) node.forEach((child) => walk(child, visit));
    else if (node && typeof node === "object") {
      visit(node as Record<string, unknown>);
      Object.values(node).forEach((child) => walk(child, visit));
    }
  };

  it("is a json_schema format with the top-level keys in schema order", () => {
    expect(ANALYSIS_FORMAT.type).toBe("json_schema");
    expect(Object.keys(schema.properties as object)).toEqual(Object.keys(AnalysisSchema.shape));
  });

  it("closes every object and keeps enums enforceable", () => {
    const enums: unknown[] = [];
    walk(schema, (node) => {
      if (node.type === "object") expect(node.additionalProperties).toBe(false);
      if (Array.isArray(node.enum)) enums.push(node.enum);
    });
    expect(enums).toContainEqual(["required", "preferred"]);
    expect(enums).toContainEqual(["high", "medium", "low"]);
    expect(enums).toContainEqual(["technical", "behavioral", "situational", "motivation"]);
  });

  it("contains no keyword the API does not support", () => {
    walk(schema, (node) => {
      for (const key of ["minimum", "maximum", "minLength", "maxLength", "maxItems", "$schema", "$ref"]) {
        expect(node, key).not.toHaveProperty(key);
      }
      if ("minItems" in node) expect([0, 1]).toContain(node.minItems);
    });
  });
});

describe("demo content", () => {
  it.each([demoTr, demoEn])("quotes CV lines verbatim and is complete ($locale)", (bundle) => {
    for (const improvement of bundle.analysis.cvImprovements) {
      expect(bundle.cvText, improvement.before).toContain(improvement.before);
    }
    expect(bundle.analysis.interviewQuestions).toHaveLength(10);
    expect(bundle.letters.formal.length).toBeGreaterThan(800);
    expect(bundle.letters.friendly.length).toBeGreaterThan(800);
    expect(AnalyzeInputSchema.safeParse({ cvText: bundle.cvText, jobText: bundle.jobText, locale: bundle.locale }).success).toBe(true);
  });

  it("keeps the two languages in sync", () => {
    const shape = (analysis: Analysis) => ({
      score: analysis.overallScore,
      breakdown: Object.values(analysis.breakdown).map((item) => item.score),
      counts: [analysis.matchedSkills.length, analysis.missingSkills.length, analysis.cvImprovements.length],
      categories: analysis.interviewQuestions.map((question) => question.category),
    });
    expect(shape(demoEn.analysis)).toEqual(shape(demoTr.analysis));
  });
});

describe("input schemas", () => {
  const cvText = "Deneyim: ".padEnd(400, "ş");
  const jobText = "Aranan nitelikler: ".padEnd(300, "ğ");

  it("normalizes whitespace before checking the limits", () => {
    const parsed = AnalyzeInputSchema.parse({ cvText: `  ${cvText}\r\n\r\n\r\n\r\nson  `, jobText, locale: "tr" });
    expect(parsed.cvText.endsWith("\n\nson")).toBe(true);
    expect(parsed.cvText.startsWith("Deneyim")).toBe(true);
  });

  it("enforces the CV and job limits", () => {
    const tooLong = AnalyzeInputSchema.safeParse({ cvText: "a".repeat(CV_MAX_CHARS + 1), jobText, locale: "tr" });
    expect(tooLong.success).toBe(false);
    expect(tooLong.error?.issues[0]?.message).toBe("too_long");
    expect(AnalyzeInputSchema.safeParse({ cvText: "a".repeat(CV_MAX_CHARS), jobText, locale: "tr" }).success).toBe(true);
    expect(AnalyzeInputSchema.safeParse({ cvText, jobText: "b".repeat(JOB_MAX_CHARS + 1), locale: "en" }).success).toBe(false);
    const tooShort = AnalyzeInputSchema.safeParse({ cvText: "kısa", jobText, locale: "tr" });
    expect(tooShort.error?.issues[0]?.message).toBe("too_short");
  });

  it("only accepts the supported locales and letter options", () => {
    expect(AnalyzeInputSchema.safeParse({ cvText, jobText, locale: "de" }).success).toBe(false);
    expect(CoverLetterOptionsSchema.safeParse({ tone: "formal", length: "long", language: "en" }).success).toBe(true);
    expect(CoverLetterOptionsSchema.safeParse({ tone: "casual", length: "long", language: "en" }).success).toBe(false);
    expect(
      CoverLetterInputSchema.safeParse({ cvText, jobText, options: { tone: "friendly", length: "short", language: "tr" } }).success,
    ).toBe(true);
  });

  it("checks the shape of an API key", () => {
    expect(ApiKeySchema.safeParse("sk-ant-api03-abcdefghijklmnopqrstuvwxyz_0123456789").success).toBe(true);
    expect(ApiKeySchema.safeParse("  sk-ant-api03-abcdefghijklmnopqrstuvwxyz  ").success).toBe(true);
    for (const key of ["", "sk-proj-abcdefghijklmnopqrstuvwxyz", "sk-ant-short", "sk-ant-has spaces in it 0123456789"]) {
      expect(ApiKeySchema.safeParse(key).success, key).toBe(false);
    }
  });
});
