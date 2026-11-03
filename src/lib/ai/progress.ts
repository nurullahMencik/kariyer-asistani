// Turns the partial JSON of a streaming analysis into a user-facing progress state.
// Structured outputs follow the schema's key order, so the keys that have appeared
// so far tell how far the answer is.

export type AnalysisStage = "connecting" | "thinking" | "scoring" | "skills" | "improvements" | "interview" | "validating";

export const ANALYSIS_STAGES: readonly AnalysisStage[] = [
  "connecting",
  "thinking",
  "scoring",
  "skills",
  "improvements",
  "interview",
  "validating",
];

export interface AnalysisProgress {
  stage: AnalysisStage;
  /** Interview questions written so far (the last and longest section). */
  questions: number;
  /** 0-100, monotonic within one analysis. */
  percent: number;
}

const MILESTONES: ReadonlyArray<[key: string, stage: AnalysisStage]> = [
  ['"breakdown"', "scoring"],
  ['"matchedSkills"', "skills"],
  ['"cvImprovements"', "improvements"],
  ['"interviewQuestions"', "interview"],
];

const BASE_PERCENT: Record<AnalysisStage, number> = {
  connecting: 2,
  thinking: 8,
  scoring: 22,
  skills: 38,
  improvements: 55,
  interview: 64,
  validating: 98,
};

export const EXPECTED_QUESTIONS = 10;

export function stageIndex(stage: AnalysisStage): number {
  return ANALYSIS_STAGES.indexOf(stage);
}

/** Progress implied by the JSON text streamed so far. */
export function progressFromPartialJson(partial: string): AnalysisProgress {
  let stage: AnalysisStage = "thinking";
  for (const [key, milestone] of MILESTONES) {
    if (partial.includes(key)) stage = milestone;
  }
  let questions = 0;
  if (stage === "interview") {
    const section = partial.slice(partial.indexOf('"interviewQuestions"'));
    questions = section.match(/"question"\s*:/g)?.length ?? 0;
  }
  return { stage, questions, percent: percentFor(stage, questions) };
}

export function percentFor(stage: AnalysisStage, questions = 0): number {
  if (stage !== "interview") return BASE_PERCENT[stage];
  const perQuestion = (BASE_PERCENT.validating - 3 - BASE_PERCENT.interview) / EXPECTED_QUESTIONS;
  return Math.round(BASE_PERCENT.interview + Math.min(questions, EXPECTED_QUESTIONS) * perQuestion);
}
