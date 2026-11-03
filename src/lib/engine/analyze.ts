import { buildCvProfile, type CvProfile, type Evidence } from "./cv";
import type { MonthPoint } from "./experience";
import { planInterview } from "./interview";
import { buildJobProfile } from "./job";
import type { LetterContext } from "./letter";
import { fill, learnTime, learnTip, M, type Locale } from "./messages";
import { AnalysisSchema, AnalyzeInputSchema, type Analysis, type AnalyzeInput } from "./schemas";
import {
  candidateYears,
  educationScore,
  evaluateUnits,
  experienceScore,
  languageScore,
  overallScore,
  technicalScore,
  unitMention,
  unitName,
  type UnitResult,
} from "./score";
import { createLexicalRanker, createSemanticRanker, type Embedder, type Ranker } from "./similarity";
import { LEVEL_NAMES } from "./education";
import { mentionName, NEIGHBOUR_CATEGORIES, SKILL_BY_ID, skillName, type SkillCategory } from "./skills";
import { suggestImprovements } from "./suggestions";
import { clip, hash, joinList, splitSentences, upperFirst } from "./text";

export interface EngineMeta {
  mode: "lexical" | "semantic";
  model: string | null;
  durationMs: number;
  /** True when the semantic model was requested but failed and keyword matching was used. */
  fellBack: boolean;
  skillsInCv: number;
  skillsInJob: number;
}

export interface EngineResult {
  analysis: Analysis;
  letter: LetterContext;
  meta: EngineMeta;
}

export interface EngineOptions {
  embedder?: Embedder | null;
  /** Reference date for "Present" in date ranges; defaults to today. */
  now?: MonthPoint;
}

const CORE: ReadonlySet<SkillCategory> = new Set(["language", "frontend", "backend", "mobile", "database", "cloud", "devops", "data", "testing", "security", "business", "design"]);
const ACHIEVEMENT_SECTIONS = new Set(["experience", "projects"]);

const isCore = (result: UnitResult) => CORE.has(SKILL_BY_ID.get(result.unit.ids[0]!)!.cat);
const importanceRank = (result: UnitResult) => (result.unit.importance === "required" ? 3 : result.unit.importance === "responsibility" ? 2 : 1);

function nowPoint(): MonthPoint {
  const date = new Date();
  return { year: date.getFullYear(), month: date.getMonth() + 1 };
}

/**
 * CV skills that make a missing skill easier to learn: its related skills first, then skills of
 * the same or a neighbouring category (Azure ← Docker, GitHub Actions), job-relevant ones first.
 */
function adjacentSkills(id: string, cv: CvProfile, jobSkills: ReadonlySet<string>): string[] {
  const entry = SKILL_BY_ID.get(id);
  if (!entry) return [];
  const cvSkills = [...cv.skills.keys()].filter((other) => other !== id && SKILL_BY_ID.get(other)?.cat !== "spoken");
  const byRelevance = (a: string, b: string) => Number(jobSkills.has(b)) - Number(jobSkills.has(a));
  const fromRelated = (entry.rel ?? []).filter((related) => cv.skills.has(related));
  const sameCategory = cvSkills.filter((other) => SKILL_BY_ID.get(other)?.cat === entry.cat).sort(byRelevance);
  const neighbours = NEIGHBOUR_CATEGORIES[entry.cat] ?? [];
  const fromNeighbours = cvSkills.filter((other) => neighbours.includes(SKILL_BY_ID.get(other)!.cat)).sort(byRelevance);
  return [...new Set([...fromRelated, ...sameCategory, ...fromNeighbours])].slice(0, 2);
}

/**
 * Runs the whole analysis on the device: parse both texts, match skills and requirements,
 * score, and write suggestions, interview questions and the letter context. Pure and
 * deterministic for the same input, date and mode.
 */
export async function analyze(input: AnalyzeInput, options: EngineOptions = {}): Promise<EngineResult> {
  const started = performance.now();
  const parsed = AnalyzeInputSchema.parse(input);
  const locale: Locale = parsed.locale;
  const t = M[locale];
  const now = options.now ?? nowPoint();

  const cv = buildCvProfile(parsed.cvText, now);
  const job = buildJobProfile(parsed.jobText);
  const results = evaluateUnits(job, cv);
  const jobSkillIds = new Set(job.units.flatMap((unit) => unit.ids));

  // Similarity: semantic when a model is available and works, keyword matching otherwise.
  let ranker: Ranker = createLexicalRanker(cv.evidence);
  let fellBack = false;
  if (options.embedder && cv.evidence.length > 0) {
    try {
      ranker = await createSemanticRanker(cv.evidence, options.embedder);
    } catch {
      fellBack = true;
    }
  }

  const statements = job.statements.filter((statement) => statement.importance !== "preferred");
  const scoredStatements = statements.length ? statements : job.statements;
  const interviewPlan = planInterview({
    job,
    results,
    locale,
    seed: String(hash(parsed.cvText + parsed.jobText)),
    adjacentFor: (id) => adjacentSkills(id, cv, jobSkillIds),
  });

  // One batch for every query, so the semantic model embeds them together.
  const queries = [...scoredStatements.map((statement) => statement.text), ...interviewPlan.map((question) => question.evidenceQuery)];
  const hints = [...scoredStatements.map((statement) => statement.skills), ...interviewPlan.map((question) => question.evidenceSkills)];
  let ranked;
  try {
    ranked = await ranker.rank(queries, hints);
  } catch {
    fellBack = true;
    ranker = createLexicalRanker(cv.evidence);
    ranked = await ranker.rank(queries, hints);
  }
  const statementRanks = ranked.slice(0, scoredStatements.length);
  const questionRanks = ranked.slice(scoredStatements.length);

  const best = statementRanks.map((list, index) => ({ statement: scoredStatements[index]!, top: list[0] ?? null }));
  const statementCoverage = best.length ? best.reduce((sum, item) => sum + (item.top?.score ?? 0), 0) / best.length : 0;
  const strongest = [...best]
    .filter((item) => item.top && item.top.score >= 0.5)
    .sort((a, b) => b.top!.score - a.top!.score || a.top!.evidence.id - b.top!.evidence.id)[0];
  const bestEvidence = strongest ? { requirement: strongest.statement.text, evidence: strongest.top!.evidence.text } : null;

  // ------------------------------------------------------------------ scores
  const technical = technicalScore(results, statementCoverage, bestEvidence, ranker.mode, locale);
  const experience = experienceScore(cv, job, locale, technical.score);
  const education = educationScore(cv, job, locale);
  const language = languageScore(cv, job, locale);
  const missingRequiredCore = results.filter((result) => result.status === "missing" && result.unit.importance === "required" && isCore(result));
  const overall = overallScore(
    { technical: technical.score, experience: experience.score, education: education.score, language: language.score },
    missingRequiredCore.length,
  );

  // ------------------------------------------------------------------ skills
  const ordered = [...results].sort((a, b) => importanceRank(b) - importanceRank(a) || a.unit.order - b.unit.order);
  const matchedSkills = ordered
    .filter((result) => result.status !== "missing")
    .slice(0, 20)
    .map((result) => {
      const name = skillName(result.matchedId!, locale);
      const quote = result.evidence ? clip(result.evidence.text, 160) : name;
      const evidence =
        result.status === "implied"
          ? locale === "tr"
            ? `${skillName(result.via!, locale)} deneyimi bunu kapsıyor: “${quote}”`
            : `Covered by ${skillName(result.via!, locale)}: “${quote}”`
          : quote;
      return { skill: name, importance: result.unit.importance === "preferred" ? ("preferred" as const) : ("required" as const), evidence };
    });

  type Missing = Analysis["missingSkills"][number] & { rank: number; mention: string };
  const missing: Missing[] = ordered
    .filter((result) => result.status === "missing")
    .map((result) => {
      const id = result.unit.ids[0]!;
      const entry = SKILL_BY_ID.get(id)!;
      const core = isCore(result);
      const impact =
        result.unit.importance === "required" ? (core ? "high" : "medium") : result.unit.importance === "responsibility" && core ? "medium" : "low";
      const adjacent = adjacentSkills(id, cv, jobSkillIds).map((other) => mentionName(other, locale));
      return {
        skill: unitName(result.unit, locale),
        importance: result.unit.importance === "preferred" ? ("preferred" as const) : ("required" as const),
        impact,
        howToClose: learnTip(entry, skillName(id, locale), locale, adjacent.length ? joinList(adjacent, locale) : null),
        timeToClose: learnTime(entry, locale),
        rank: (impact === "high" ? 30 : impact === "medium" ? 20 : 10) + importanceRank(result),
        mention: unitMention(result.unit, locale),
      };
    });

  const years = candidateYears(cv);
  if (job.minYears && years !== null && years < job.minYears) {
    const ratio = years / job.minYears;
    missing.push({
      skill: fill(t.gapYears, { years: job.minYears }),
      importance: "required",
      impact: ratio < 0.6 ? "high" : "medium",
      howToClose: t.gapYearsHow,
      timeToClose: t.gapYearsTime,
      rank: (ratio < 0.6 ? 30 : 20) + 3.5,
      mention: fill(t.gapYears, { years: job.minYears }).toLocaleLowerCase(locale === "tr" ? "tr-TR" : "en-US"),
    });
  }
  for (const gap of language.gaps) {
    const entry = SKILL_BY_ID.get(gap.id)!;
    const severe = gap.actual === null;
    missing.push({
      skill: fill(t.gapLanguage, { language: skillName(gap.id, locale), level: gap.required }),
      importance: "required",
      impact: severe ? "high" : "medium",
      howToClose: learnTip(entry, skillName(gap.id, locale), locale, null),
      timeToClose: learnTime(entry, locale),
      rank: (severe ? 30 : 20) + 3.2,
      mention: fill(t.gapLanguage, { language: skillName(gap.id, locale), level: gap.required }),
    });
  }
  if (education.gap) {
    missing.push({
      skill: education.gap.field ? fill(t.gapEducation, education.gap) : education.gap.level,
      importance: "required",
      impact: "medium",
      howToClose: t.gapEducationHow,
      timeToClose: t.gapEducationTime,
      rank: 23,
      mention: education.gap.level,
    });
  }
  const missingSorted = missing
    .map((item, index) => ({ item, index }))
    .sort((a, b) => b.item.rank - a.item.rank || a.index - b.index)
    .slice(0, 12)
    .map(({ item }) => item);
  const missingSkills = missingSorted.map(({ rank: _rank, mention: _mention, ...rest }) => rest);

  // ------------------------------------------------------------------ verdict, summary, strengths
  // Matched units, most important first and technical skills before soft ones.
  const topMatched = ordered
    .filter((result) => result.status !== "missing")
    .sort((a, b) => Number(isCore(b)) - Number(isCore(a)) || importanceRank(b) - importanceRank(a) || a.unit.order - b.unit.order);
  const topRequired = topMatched.filter((result) => result.unit.importance === "required" && result.status === "direct");
  const gapNames = missingSorted.filter((item) => item.importance === "required").map((item) => item.mention);
  const band = overall >= 90 ? "excellent" : overall >= 75 ? "strong" : overall >= 60 ? "partial" : "weak";
  const verdict =
    band === "excellent"
      ? t.verdictExcellent
      : band === "strong"
        ? gapNames.length
          ? fill(t.verdictStrong, { gap: gapNames[0]! })
          : t.verdictStrongNoGap
        : band === "partial"
          ? fill(t.verdictPartial, { gap: joinList(gapNames.slice(0, 2).length ? gapNames.slice(0, 2) : [missingSkills[0]?.skill ?? "—"], locale) })
          : t.verdictWeak;

  const who = cv.name ?? t.summaryCandidate;
  const whose = cv.name ? (locale === "en" ? `${cv.name}${/s$/i.test(cv.name) ? "'" : "'s"}` : cv.name) : t.summaryCandidatePossessive;
  const summaryParts = [
    topMatched.length
      ? fill(t.summaryMatch, { who, whose, list: joinList(topMatched.slice(0, 3).map((result) => mentionName(result.matchedId!, locale)), locale) })
      : fill(t.summaryNoMatch, { who, whose }),
  ];
  if (job.minYears && years !== null) {
    summaryParts.push(
      years >= job.minYears
        ? t.summaryExperienceOk
        : (() => {
            const gap = Math.max(1, Math.round(job.minYears - years));
            return fill(t.summaryExperienceShort, { years: job.minYears, gap, unit: gap === 1 ? t.yearUnit : t.yearsUnit });
          })(),
    );
  }
  summaryParts.push(gapNames.length ? fill(t.summaryGap, { list: joinList(gapNames.slice(0, 2), locale) }) : t.summaryNoGap);

  const relevance = (item: Evidence) => item.skills.filter((id) => jobSkillIds.has(id)).length;
  const achievements = cv.evidence
    .filter((item) => ACHIEVEMENT_SECTIONS.has(item.section) && item.text.length >= 30 && item.text.length <= 220)
    .map((item) => ({ item, score: (item.hasNumber ? 2 : 0) + relevance(item) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.item.id - b.item.id)
    .map((entry) => entry.item);

  const strengths: string[] = [];
  if (topRequired.length) strengths.push(fill(t.strengthSkills, { list: joinList(topRequired.slice(0, 3).map((result) => mentionName(result.matchedId!, locale)), locale) }));
  if (years !== null && years >= 2) strengths.push(fill(t.strengthYears, { years: Math.floor(years) }));
  const quantified = achievements.find((item) => item.hasNumber);
  if (quantified) strengths.push(fill(t.strengthNumbers, { evidence: clip(quantified.text, 140) }));
  if (job.education && education.score >= 95 && cv.education.level >= 3) strengths.push(fill(t.strengthEducation, { level: LEVEL_NAMES[cv.education.level][locale] }));
  const certs = [...cv.skills.keys()].filter((id) => SKILL_BY_ID.get(id)?.cat === "cert");
  if (certs.length) strengths.push(fill(t.strengthCert, { list: joinList(certs.slice(0, 3).map((id) => skillName(id, locale)), locale) }));
  if (strongest && strongest.top!.evidence.id !== quantified?.id && strongest.top!.score >= 0.6) {
    strengths.push(fill(t.strengthEvidence, { requirement: clip(strongest.statement.text, 90), evidence: clip(strongest.top!.evidence.text, 120) }));
  }
  if (strengths.length === 0) strengths.push(t.strengthFallback);
  for (let index = 0; index < strengths.length; index += 1) strengths[index] = upperFirst(strengths[index]!, locale);

  // ------------------------------------------------------------------ improvements and interview
  const impliedOnly = results
    .filter((result) => result.status === "implied" && SKILL_BY_ID.get(result.matchedId!)!.cat !== "soft")
    .map((result) => ({ id: result.matchedId!, via: result.via! }));
  const cvImprovements = suggestImprovements({
    cv,
    locale,
    matchedSkillIds: topRequired.map((result) => result.matchedId!),
    impliedOnly,
    jobSkillIds,
    role: job.title,
    years,
  });

  const usable = (item: Evidence) => item.section !== "skills" && item.section !== "header" && item.text.length >= 20;
  const interviewQuestions = interviewPlan.map((question, index) => {
    const ranks = questionRanks[index] ?? [];
    const scoreOf = new Map(ranks.map((item) => [item.evidence.id, item.score]));
    // Sentences that show the skill in question come first, best-ranked first; then other close matches.
    const showsSkill = cv.evidence
      .filter((item) => usable(item) && question.evidenceSkills.some((id) => item.skills.includes(id)))
      .sort((a, b) => (scoreOf.get(b.id) ?? 0) - (scoreOf.get(a.id) ?? 0) || a.id - b.id);
    const related = ranks.filter((item) => usable(item.evidence) && item.score >= 0.3).map((item) => item.evidence);
    const examples = [...new Map([...showsSkill, ...related].map((item) => [item.id, item])).values()].slice(0, 2).map((item) => clip(item.text, 140));
    return {
      category: question.category,
      question: question.question,
      whyAsked: question.whyAsked,
      answerOutline: question.answerOutline,
      cvExamples: examples,
    };
  });

  // ------------------------------------------------------------------ warnings
  const inputWarnings: string[] = [];
  if (cv.experience.entries.length === 0) inputWarnings.push(t.warnNoDates);
  if (!job.structured) inputWarnings.push(t.warnUnstructured);
  if (job.units.length < 3) inputWarnings.push(fill(t.warnFewSkills, { count: job.units.length }));
  if (cv.wordCount < 150) inputWarnings.push(fill(t.warnShortCv, { words: cv.wordCount }));
  if (fellBack) inputWarnings.push(t.warnSemanticFailed);

  const analysis = AnalysisSchema.parse({
    candidateName: cv.name ?? "",
    jobTitle: job.title ?? t.jobFallback,
    company: job.company ?? "",
    breakdown: {
      technical: { score: technical.score, rationale: technical.rationale },
      experience: { score: experience.score, rationale: experience.rationale },
      education: { score: education.score, rationale: education.rationale },
      language: { score: language.score, rationale: language.rationale },
    },
    overallScore: overall,
    verdict,
    summary: summaryParts.join(" "),
    strengths: strengths.slice(0, 6),
    matchedSkills,
    missingSkills,
    cvImprovements: cvImprovements.slice(0, 10),
    interviewQuestions,
    inputWarnings: inputWarnings.slice(0, 5),
  });

  // ------------------------------------------------------------------ letter facts
  const recent = cv.experience.entries.find((entry) => !entry.internship) ?? null;
  const recentSkills = recent
    ? [...new Set(cv.evidence.filter((item) => item.company === recent.company).flatMap((item) => item.skills))]
        .filter((id) => CORE.has(SKILL_BY_ID.get(id)!.cat))
        .sort((a, b) => Number(jobSkillIds.has(b)) - Number(jobSkillIds.has(a)))
        .slice(0, 4)
    : [];
  const firstGap = missingRequiredCore[0];
  const aboutSentences = job.about.flatMap((line) => splitSentences(line));
  const letter: LetterContext = {
    cvLanguage: cv.language,
    jobLanguage: job.language,
    name: cv.name,
    role: job.title,
    company: job.company,
    years,
    topSkills: [...new Set([...topRequired, ...topMatched].filter(isCore).map((result) => result.matchedId!))].slice(0, 4),
    softSkills: topMatched
      .filter((result) => ["soft", "method"].includes(SKILL_BY_ID.get(result.matchedId!)!.cat) && result.status === "direct")
      .map((result) => result.matchedId!)
      .slice(0, 2),
    gap: firstGap ? { id: firstGap.unit.ids[0]!, adjacent: adjacentSkills(firstGap.unit.ids[0]!, cv, jobSkillIds) } : null,
    achievements: achievements.slice(0, 3).map((item) => ({ text: item.text, company: item.company ?? null })),
    recentCompany: recent?.company || null,
    recentSkills,
    // The shortest company sentence with a number ("300.000 events a day") makes the best hook.
    hook: [...aboutSentences].filter((sentence) => /\d/.test(sentence)).sort((a, b) => a.length - b.length)[0] ?? aboutSentences[0] ?? null,
    seed: String(hash(parsed.cvText + parsed.jobText)),
  };

  return {
    analysis,
    letter,
    meta: {
      mode: ranker.mode,
      model: ranker.mode === "semantic" ? (ranker.model ?? null) : null,
      durationMs: Math.round(performance.now() - started),
      fellBack,
      skillsInCv: cv.skills.size,
      skillsInJob: job.units.length,
    },
  };
}
