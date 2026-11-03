import type { CvProfile, Evidence } from "./cv";
import { LEVEL_NAMES, RELATED_FIELDS, type FieldGroup } from "./education";
import type { Importance, JobProfile, Unit } from "./job";
import { fill, M, type Locale } from "./messages";
import { mentionName, SKILL_BY_ID, skillName, type SkillCategory } from "./skills";
import { CEFR, cefrIndex, type Cefr } from "./spoken";
import { clip, joinList } from "./text";

// ----------------------------------------------------------------------------- skill units

export interface UnitResult {
  unit: Unit;
  status: "direct" | "implied" | "missing";
  /** The skill of the unit that the CV covers. */
  matchedId?: string;
  /** For implied matches: the CV skill that implies it. */
  via?: string;
  evidence?: Evidence;
  credit: number;
  weight: number;
}

// Responsibilities describe the job more than they demand a skill, so they weigh less.
const IMPORTANCE_WEIGHT: Record<Importance, number> = { required: 3, responsibility: 0.5, preferred: 0.6 };
const CATEGORY_WEIGHT: Partial<Record<SkillCategory, number>> = { soft: 0.5, method: 0.7, tool: 0.8, design: 0.9 };
const IMPLIED_CREDIT = 0.75;

export function evaluateUnits(job: JobProfile, cv: CvProfile): UnitResult[] {
  return job.units.map((unit) => {
    const category = SKILL_BY_ID.get(unit.ids[0]!)!.cat;
    const weight = IMPORTANCE_WEIGHT[unit.importance] * (CATEGORY_WEIGHT[category] ?? 1);
    const direct = unit.ids.find((id) => cv.skills.has(id));
    if (direct) return { unit, status: "direct", matchedId: direct, evidence: cv.skills.get(direct), credit: 1, weight };
    const viaId = unit.ids.find((id) => cv.impliedSkills.has(id));
    if (viaId) {
      const via = cv.impliedSkills.get(viaId)!;
      return { unit, status: "implied", matchedId: viaId, via, evidence: cv.skills.get(via), credit: IMPLIED_CREDIT, weight };
    }
    return { unit, status: "missing", credit: 0, weight };
  });
}

export function coverage(results: readonly UnitResult[]): number {
  const total = results.reduce((sum, result) => sum + result.weight, 0);
  if (total === 0) return 0;
  return results.reduce((sum, result) => sum + result.credit * result.weight, 0) / total;
}

/** Name of a unit: "Azure" or "RabbitMQ / Azure Service Bus / Apache Kafka". */
export function unitName(unit: Unit, locale: Locale): string {
  return unit.ids.map((id) => skillName(id, locale)).join(" / ");
}

/** Unit name for the middle of a sentence. */
export function unitMention(unit: Unit, locale: Locale): string {
  return unit.ids.map((id) => mentionName(id, locale)).join(" / ");
}

// ----------------------------------------------------------------------------- sub-scores

export interface SubScore {
  score: number;
  rationale: string;
}

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

export function technicalScore(
  results: readonly UnitResult[],
  statementCoverage: number,
  bestEvidence: { requirement: string; evidence: string } | null,
  mode: "lexical" | "semantic",
  locale: Locale,
): SubScore {
  const t = M[locale];
  const parts: string[] = [];
  let score: number;
  if (results.length === 0) {
    score = clamp(100 * Math.pow(statementCoverage, 0.8));
    parts.push(t.techNoSkills);
  } else {
    const cov = coverage(results);
    // A concave curve: covering 60% of what a posting lists already makes a solid candidate.
    score = clamp(100 * (0.85 * Math.pow(cov, 0.6) + 0.15 * statementCoverage));
    const required = results.filter((result) => result.unit.importance === "required");
    const matched = results.filter((result) => result.status !== "missing");
    parts.push(
      fill(t.techCoverage, {
        matched: matched.length,
        total: results.length,
        reqMatched: required.filter((result) => result.status !== "missing").length,
        reqTotal: required.length,
      }),
    );
    const strong = matched.filter((result) => result.unit.importance === "required").slice(0, 4);
    if (strong.length) parts.push(fill(t.techStrong, { list: joinList(strong.map((result) => mentionName(result.matchedId!, locale)), locale) }));
    const missing = required.filter((result) => result.status === "missing").slice(0, 3);
    if (missing.length) parts.push(fill(t.techMissing, { list: joinList(missing.map((result) => unitMention(result.unit, locale)), locale) }));
  }
  parts.push(fill(t.techStatements, { percent: Math.round(statementCoverage * 100), mode: mode === "semantic" ? t.modeSemantic : t.modeLexical }));
  if (bestEvidence) parts.push(fill(t.techEvidence, { evidence: clip(bestEvidence.evidence, 140).replace(/[.!?]$/, "") }));
  return { score, rationale: parts.join(" ") };
}

export function candidateYears(cv: CvProfile): number | null {
  if (cv.experience.months > 0) return cv.experience.months / 12;
  return cv.experience.claimedYears;
}

function formatYears(years: number, locale: Locale): string {
  const rounded = Math.round(years * 2) / 2;
  return new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-US", { maximumFractionDigits: 1 }).format(rounded);
}

/**
 * Years in an unrelated field count only partly: with a technical fit below 50 the experience
 * score is scaled down (six years in marketing are not six years of DevOps).
 */
export function experienceScore(cv: CvProfile, job: JobProfile, locale: Locale, technicalFit = 100): SubScore {
  const t = M[locale];
  const years = candidateYears(cv);
  const required = job.minYears;
  const parts: string[] = [];

  if (cv.experience.months > 0) {
    const intern = cv.experience.internshipMonths > 0 ? fill(t.expInternship, { months: cv.experience.internshipMonths }) : "";
    parts.push(fill(t.expComputed, { years: formatYears(years!, locale), intern }));
  } else if (years !== null) {
    parts.push(fill(t.expClaimed, { years }));
  } else {
    parts.push(t.expUnknown);
  }

  let score: number;
  if (required) {
    parts.push(fill(t.expRequired, { years: required }));
    if (years === null) score = 35;
    else if (years >= required) {
      score = clamp(90 + (years - required) * 4);
      parts.push(t.expMeets);
    } else {
      score = clamp(Math.max(15, 95 * Math.pow(years / required, 1.4)));
      const gap = required - years;
      parts.push(fill(t.expShort, { gap: formatYears(gap, locale), unit: Math.round(gap * 2) / 2 === 1 ? t.yearUnit : t.yearsUnit }));
    }
  } else {
    parts.push(t.expNoRequirement);
    score = years === null ? 60 : years >= 5 ? 95 : years >= 3 ? 88 : years >= 1 ? 75 : cv.experience.internshipMonths > 0 ? 58 : 60;
  }

  if (technicalFit < 50) {
    score = clamp(score * (0.5 + technicalFit / 100));
    parts.push(t.expUnrelated);
  }
  const latest = cv.experience.entries.find((entry) => !entry.internship);
  if (latest && latest.title) parts.push(fill(t.expEntries, { title: latest.title, company: latest.company ? ` — ${latest.company}` : "" }));
  return { score, rationale: parts.join(" ") };
}

const FIELD_KEY: Record<FieldGroup, keyof (typeof M)["tr"]> = {
  computing: "fieldComputing",
  engineering: "fieldEngineering",
  math: "fieldMath",
  business: "fieldBusiness",
  design: "fieldDesign",
  communication: "fieldCommunication",
  law: "fieldLaw",
  health: "fieldHealth",
  science: "fieldScience",
};

export function fieldLabel(fields: readonly FieldGroup[], locale: Locale): string {
  return joinList(fields.slice(0, 2).map((field) => M[locale][FIELD_KEY[field]]), locale);
}

export interface EducationResult extends SubScore {
  gap: { level: string; field: string } | null;
}

export function educationScore(cv: CvProfile, job: JobProfile, locale: Locale): EducationResult {
  const t = M[locale];
  const parts: string[] = [];
  const level = cv.education.level;
  const cvField = cv.education.fields.length ? ` (${fieldLabel(cv.education.fields, locale)})` : "";
  parts.push(level > 0 ? fill(t.eduCv, { level: LEVEL_NAMES[level][locale], field: cvField }) : t.eduCvNone);

  const requirement = job.education;
  let score: number;
  let gap: EducationResult["gap"] = null;
  if (!requirement) {
    parts.push(t.eduNoRequirement);
    score = level >= 3 ? 95 : level === 2 ? 85 : level === 1 ? 75 : 70;
  } else {
    const reqField = requirement.fields.length ? ` (${fieldLabel(requirement.fields, locale)})` : "";
    parts.push(fill(t.eduRequired, { level: LEVEL_NAMES[requirement.level][locale], field: reqField }));
    const accepted = new Set<FieldGroup>(requirement.fields);
    if (requirement.relatedAccepted) for (const field of requirement.fields) for (const related of RELATED_FIELDS[field]) accepted.add(related);
    const fieldOk = requirement.fields.length === 0 || cv.education.fields.some((field) => accepted.has(field));
    if (level >= requirement.level) {
      score = fieldOk ? 100 : 75;
      parts.push(fieldOk ? t.eduMeets : t.eduFieldOff);
    } else {
      score = level === 0 ? 45 : level === requirement.level - 1 ? 55 : 30;
      parts.push(t.eduBelow);
      gap = { level: LEVEL_NAMES[requirement.level][locale], field: reqField ? fieldLabel(requirement.fields, locale) : "" };
    }
  }
  if (cv.education.line) parts.push(fill(t.eduLine, { line: clip(cv.education.line, 120) }));
  return { score, rationale: parts.join(" "), gap };
}

export interface LanguageGap {
  id: string;
  required: Cefr;
  actual: Cefr | null;
}

export interface LanguageResult extends SubScore {
  gaps: LanguageGap[];
}

export function languageScore(cv: CvProfile, job: JobProfile, locale: Locale): LanguageResult {
  const t = M[locale];
  const parts: string[] = [];
  const gaps: LanguageGap[] = [];
  let weighted = 0;
  let totalWeight = 0;

  for (const requirement of job.languages) {
    const required: Cefr = requirement.level ?? (requirement.explicit ? "B2" : "B2");
    const listed = cv.languages.get(requirement.id);
    const writtenIn = (requirement.id === "turkish" && cv.language === "tr") || (requirement.id === "english" && cv.language === "en");
    let actual: Cefr | null = listed?.level ?? null;
    if (!actual && listed) actual = writtenIn ? (requirement.id === "turkish" ? "C2" : "C1") : "B1";
    if (!actual && writtenIn) actual = requirement.id === "turkish" ? "C2" : "C1";

    const diff = actual ? cefrIndex(actual) - cefrIndex(required) : null;
    const value = diff === null ? 15 : diff >= 0 ? 100 : diff === -1 ? 70 : diff === -2 ? 45 : 25;
    const weight = requirement.explicit ? 1 : 0.5;
    weighted += value * weight;
    totalWeight += weight;

    const name = skillName(requirement.id, locale);
    const actualText = actual
      ? listed?.level
        ? fill(t.langLevel, { level: actual })
        : listed
          ? t.langNoLevel
          : t.langWrittenIn
      : t.langMissing;
    parts.push(
      requirement.explicit
        ? fill(t.langExplicit, { language: name, required: requirement.level ?? "—", actual: actualText })
        : fill(t.langInferred, { language: name, actual: actualText }),
    );
    if (requirement.explicit && (diff === null || diff < 0)) gaps.push({ id: requirement.id, required, actual });
  }

  return { score: totalWeight ? clamp(weighted / totalWeight) : 80, rationale: parts.join(" "), gaps };
}

// ----------------------------------------------------------------------------- overall

export const WEIGHTS = { technical: 0.4, experience: 0.3, education: 0.15, language: 0.15 } as const;

/**
 * The weighted breakdown, capped when required core skills are missing: one missing keeps the
 * score at most 89, three at most 79, five at most 69.
 */
export function overallScore(
  breakdown: { technical: number; experience: number; education: number; language: number },
  missingRequiredCore: number,
): number {
  const weighted =
    breakdown.technical * WEIGHTS.technical +
    breakdown.experience * WEIGHTS.experience +
    breakdown.education * WEIGHTS.education +
    breakdown.language * WEIGHTS.language;
  const cap = missingRequiredCore >= 5 ? 69 : missingRequiredCore >= 3 ? 79 : missingRequiredCore >= 1 ? 89 : 100;
  return clamp(Math.min(weighted, cap));
}

export { CEFR };
