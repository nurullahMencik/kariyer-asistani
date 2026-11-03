import { describe, expect, it } from "vitest";
import { PAIRS } from "./__fixtures__/pairs";
import { analyze } from "./analyze";
import { QUESTION_BANK } from "./interview";
import { SKILL_BY_ID } from "./skills";

const NOW = { year: 2026, month: 11 };

describe("interview question bank", () => {
  it("has at least 150 bilingual questions with answer outlines", () => {
    expect(QUESTION_BANK.length).toBeGreaterThanOrEqual(150);
    expect(new Set(QUESTION_BANK.map((question) => question.id)).size).toBe(QUESTION_BANK.length);
    for (const question of QUESTION_BANK) {
      for (const language of ["tr", "en"] as const) {
        expect(question[language].q.length, question.id).toBeGreaterThan(15);
        expect(question[language].o.length, question.id).toBeGreaterThanOrEqual(2);
      }
      for (const id of question.skills ?? []) expect(SKILL_BY_ID.has(id), `${question.id} → ${id}`).toBe(true);
    }
    const types = new Set(QUESTION_BANK.map((question) => question.type));
    expect([...types].sort()).toEqual(["behavioral", "gap", "motivation", "situational", "technical"]);
  });
});

describe("question selection", () => {
  it.each(PAIRS)("$id: ten questions, mixed categories, with CV-based answer hints", async (pair) => {
    const { analysis } = await analyze({ cvText: pair.cv, jobText: pair.job, locale: pair.locale }, { now: NOW });
    const questions = analysis.interviewQuestions;
    expect(questions).toHaveLength(10);
    expect(new Set(questions.map((question) => question.question)).size).toBe(10);
    const categories = new Set(questions.map((question) => question.category));
    expect(categories.has("technical")).toBe(true);
    expect(categories.has("behavioral")).toBe(true);
    for (const question of questions) {
      expect(question.question).not.toMatch(/\{\w+\}/);
      expect(question.answerOutline.length).toBeGreaterThanOrEqual(2);
      expect(question.whyAsked.length).toBeGreaterThan(20);
    }
    // An unrelated CV has little to offer as examples; a matching one has plenty.
    if (pair.id !== "mismatch") expect(questions.filter((question) => question.cvExamples.length > 0).length).toBeGreaterThanOrEqual(3);
  });

  it("asks about the posting's skills the CV covers and about its main gap", async () => {
    const pair = PAIRS[0]!;
    const { analysis } = await analyze({ cvText: pair.cv, jobText: pair.job, locale: "tr" }, { now: NOW });
    const text = analysis.interviewQuestions.map((question) => question.question).join("\n");
    expect(text).toMatch(/Next\.js|TypeScript|React|ASP\.NET Core/);
    expect(text).toContain("Azure");
    const azure = analysis.interviewQuestions.find((question) => question.question.includes("Azure"))!;
    expect(azure.whyAsked).toContain("CV'nizde görünmüyor");
    const why = analysis.interviewQuestions.find((question) => question.question.startsWith("Neden"));
    expect(why?.question).toBe("Neden Rotaport Lojistik Teknolojileri ve neden bu rol?");
  });

  it("is deterministic", async () => {
    const pair = PAIRS[2]!;
    const run = async () => (await analyze({ cvText: pair.cv, jobText: pair.job, locale: pair.locale }, { now: NOW })).analysis.interviewQuestions;
    expect(await run()).toEqual(await run());
  });
});
