import { describe, expect, it } from "vitest";
import { demoTr } from "@/data/demo/tr";
import { ANALYSIS_STAGES, progressFromPartialJson, stageIndex } from "./progress";

describe("progressFromPartialJson", () => {
  const json = JSON.stringify(demoTr.analysis);

  it("moves through the stages in order as the JSON streams in", () => {
    let lastPercent = 0;
    let lastStage = 0;
    const seen = new Set<string>();
    for (let end = 1; end <= json.length; end += 97) {
      const progress = progressFromPartialJson(json.slice(0, end));
      expect(progress.percent).toBeGreaterThanOrEqual(lastPercent);
      expect(stageIndex(progress.stage)).toBeGreaterThanOrEqual(lastStage);
      lastPercent = progress.percent;
      lastStage = stageIndex(progress.stage);
      seen.add(progress.stage);
    }
    expect([...seen]).toEqual(["thinking", "scoring", "skills", "improvements", "interview"]);
  });

  it("counts interview questions and stays below 100% until validated", () => {
    const progress = progressFromPartialJson(json);
    expect(progress.stage).toBe("interview");
    expect(progress.questions).toBe(10);
    expect(progress.percent).toBeLessThan(100);
    expect(progress.percent).toBeGreaterThan(90);
  });

  it("lists every stage once", () => {
    expect(new Set(ANALYSIS_STAGES).size).toBe(ANALYSIS_STAGES.length);
  });
});
