import { describe, expect, it } from "vitest";
import { PAIRS } from "./__fixtures__/pairs";
import { analyze } from "./analyze";
import { AnalysisSchema, AnalyzeInputSchema } from "./schemas";
import { overallScore } from "./score";

const NOW = { year: 2026, month: 11 };

describe("scores", () => {
  it.each(PAIRS)("$id scores within the expected range and returns a valid Analysis", async (pair) => {
    const { analysis, meta } = await analyze({ cvText: pair.cv, jobText: pair.job, locale: pair.locale }, { now: NOW });
    expect(AnalysisSchema.safeParse(analysis).success).toBe(true);
    expect(analysis.overallScore).toBeGreaterThanOrEqual(pair.score[0]);
    expect(analysis.overallScore).toBeLessThanOrEqual(pair.score[1]);
    expect(meta.mode).toBe("lexical");
    for (const part of Object.values(analysis.breakdown)) {
      expect(part.score).toBeGreaterThanOrEqual(0);
      expect(part.score).toBeLessThanOrEqual(100);
      expect(part.rationale.length).toBeGreaterThan(20);
    }
  });

  it("ranks a matching CV far above an unrelated one for the same posting", async () => {
    const devops = PAIRS.find((pair) => pair.id === "tr-devops")!;
    const mismatch = PAIRS.find((pair) => pair.id === "mismatch")!;
    const good = await analyze({ cvText: devops.cv, jobText: devops.job, locale: "tr" }, { now: NOW });
    const bad = await analyze({ cvText: mismatch.cv, jobText: mismatch.job, locale: "tr" }, { now: NOW });
    expect(good.analysis.overallScore - bad.analysis.overallScore).toBeGreaterThan(35);
    expect(bad.analysis.breakdown.experience.rationale).toContain("kısmen sayıldı");
  });

  it("is deterministic: the same input always gives the same result", async () => {
    const pair = PAIRS[0]!;
    const first = await analyze({ cvText: pair.cv, jobText: pair.job, locale: "tr" }, { now: NOW });
    const second = await analyze({ cvText: pair.cv, jobText: pair.job, locale: "tr" }, { now: NOW });
    expect(second.analysis).toEqual(first.analysis);
    expect(second.letter).toEqual(first.letter);
  });

  it("explains each sub-score with evidence from the documents", async () => {
    const pair = PAIRS[0]!;
    const { analysis } = await analyze({ cvText: pair.cv, jobText: pair.job, locale: "tr" }, { now: NOW });
    expect(analysis.breakdown.technical.rationale).toMatch(/zorunlu olanlarda bu oran \d+\/\d+/);
    expect(analysis.breakdown.technical.rationale).toContain("Microsoft Azure");
    expect(analysis.breakdown.experience.rationale).toContain("İlan en az 5 yıl istiyor");
    expect(analysis.breakdown.experience.rationale).toContain("staj ayrıca sayıldı");
    expect(analysis.breakdown.education.rationale).toContain("Dokuz Eylül Üniversitesi");
    expect(analysis.breakdown.language.rationale).toContain("İngilizce: ilan C1 istiyor, CV'de B2");
    expect(analysis.matchedSkills.find((skill) => skill.skill === "Next.js")?.evidence).toContain("Next.js ve TypeScript ile yönetim paneli");
  });

  it("lists gaps with importance, impact, a plan and a time estimate", async () => {
    const pair = PAIRS[0]!;
    const { analysis } = await analyze({ cvText: pair.cv, jobText: pair.job, locale: "tr" }, { now: NOW });
    const azure = analysis.missingSkills.find((item) => item.skill === "Microsoft Azure")!;
    expect(azure).toMatchObject({ importance: "required", impact: "high" });
    expect(azure.howToClose).toContain("AZ-204");
    expect(azure.timeToClose).toBe("2–3 ay");
    expect(analysis.missingSkills.map((item) => item.skill)).toEqual(expect.arrayContaining(["En az 5 yıl deneyim", "İngilizce C1"]));
    // High-impact gaps come first.
    const impacts = analysis.missingSkills.map((item) => item.impact);
    expect(impacts.indexOf("high")).toBe(0);
  });

  it("writes everything in the interface language", async () => {
    const pair = PAIRS[0]!;
    const { analysis } = await analyze({ cvText: pair.cv, jobText: pair.job, locale: "en" }, { now: NOW });
    expect(analysis.verdict).toMatch(/^A strong candidate|^Partial fit|^Excellent fit|^Weak fit/);
    expect(analysis.breakdown.experience.rationale).toContain("The posting asks for at least 5 years");
    expect(analysis.missingSkills.find((item) => item.skill === "Query optimization")).toBeDefined();
  });

  it("caps the score when required core skills are missing", () => {
    const perfect = { technical: 100, experience: 100, education: 100, language: 100 };
    expect(overallScore(perfect, 0)).toBe(100);
    expect(overallScore(perfect, 1)).toBe(89);
    expect(overallScore(perfect, 3)).toBe(79);
    expect(overallScore(perfect, 5)).toBe(69);
  });
});

describe("input validation", () => {
  it("normalizes the texts and enforces the limits", () => {
    expect(AnalyzeInputSchema.safeParse({ cvText: "kısa", jobText: "x".repeat(200), locale: "tr" }).error?.issues[0]?.message).toBe("too_short");
    expect(AnalyzeInputSchema.safeParse({ cvText: "a".repeat(15_001), jobText: "x".repeat(200), locale: "tr" }).error?.issues[0]?.message).toBe("too_long");
    expect(AnalyzeInputSchema.safeParse({ cvText: "a".repeat(400), jobText: "x".repeat(8_001), locale: "en" }).success).toBe(false);
    expect(AnalyzeInputSchema.safeParse({ cvText: "a".repeat(400), jobText: "x".repeat(200), locale: "de" }).success).toBe(false);
    const parsed = AnalyzeInputSchema.parse({ cvText: `  ${"ş".repeat(300)}\r\n\r\n\r\nson  `, jobText: "x".repeat(200), locale: "tr" });
    expect(parsed.cvText.endsWith("\n\nson")).toBe(true);
  });

  it("rejects invalid input before doing any work", async () => {
    await expect(analyze({ cvText: "kısa", jobText: "kısa", locale: "tr" })).rejects.toThrow();
  });
});
