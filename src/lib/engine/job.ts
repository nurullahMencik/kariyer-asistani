import { educationRequirement, type EducationRequirement } from "./education";
import { requiredYears } from "./experience";
import { jobHeading, splitJob, type JobSection } from "./sections";
import { createMatcher, implied, SKILL_BY_ID, type SkillHit } from "./skills";
import { levelIn, type Cefr } from "./spoken";
import { detectLanguage, fold, splitSentences, stripApostropheSuffixes } from "./text";

export type Importance = "required" | "responsibility" | "preferred";

const IMPORTANCE_RANK: Record<Importance, number> = { required: 3, responsibility: 2, preferred: 1 };

/** One thing the posting asks for: a single skill, or alternatives ("SQL Server veya PostgreSQL"). */
export interface Unit {
  key: string;
  ids: string[];
  any: boolean;
  importance: Importance;
  line: string;
  order: number;
}

export interface Statement {
  text: string;
  importance: Importance;
  skills: string[];
}

export interface LanguageRequirement {
  id: string;
  level: Cefr | null;
  explicit: boolean;
  line: string;
}

export interface JobProfile {
  language: "tr" | "en";
  title: string | null;
  company: string | null;
  units: Unit[];
  statements: Statement[];
  minYears: number | null;
  minYearsLine: string | null;
  education: EducationRequirement | null;
  languages: LanguageRequirement[];
  about: string[];
  /** False when no requirement/responsibility headings were found (importance then comes from cue words). */
  structured: boolean;
}

const PREFERRED_CUE = /(tercih|arti olarak|artidir|arti\b|avantaj|olsa iyi|olmasi iyi|nice to have|nice-to-have|is a plus|a plus|bonus|preferred|preferably|ideally|desirable|would be great)/;
const OR_SEPARATOR = /^\s*(?:,\s*)?(?:veya|ya da|yahut|or|and\/or|ve\/veya|\/|ya)\s*$/;
const LIST_SEPARATOR = /^\s*(?:,|ve|and|&|\+)?\s*$/;
const COMPANY_SUFFIX = /\b(a\.ş\.?|a\.s\.?|ltd\.?|şti\.?|inc\.?|gmbh|llc|corp\.?|teknoloji\w*|yazılım|bilişim|technologies|technology|software|labs?|solutions|çözümleri|holding|group|grubu|bank|bankası|systems|sistemleri)\b/iu;

function sectionImportance(section: JobSection, line: string, structured: boolean): Importance | null {
  const cue = PREFERRED_CUE.test(fold(line));
  switch (section) {
    case "required":
      return cue ? "preferred" : "required";
    case "preferred":
      return "preferred";
    case "responsibilities":
      return "responsibility";
    case "other":
    case "header":
      return structured ? null : cue ? "preferred" : "required";
    default:
      return null;
  }
}

function parenthesisDepth(text: string, position: number): number {
  let depth = 0;
  for (let index = 0; index < position; index += 1) {
    if (text[index] === "(") depth += 1;
    else if (text[index] === ")") depth = Math.max(0, depth - 1);
  }
  return depth;
}

/** Turns the skill hits of one line into units: lists joined by "veya/or" become alternatives. */
export function unitsFromLine(line: string, hits: SkillHit[]): Array<{ ids: string[]; any: boolean }> {
  const stripped = stripApostropheSuffixes(line);
  const folded = fold(stripped);
  const relevant = hits.filter((hit) => SKILL_BY_ID.get(hit.id)?.cat !== "spoken");

  // "Azure (App Service, Functions, Service Bus vb.)": items in parentheses right after a skill are examples of it.
  const kept = relevant.filter((hit, index) => {
    if (parenthesisDepth(stripped, hit.start) === 0) return true;
    const owner = relevant.slice(0, index).reverse().find((other) => parenthesisDepth(stripped, other.start) === 0);
    return !owner;
  });

  const groups: Array<{ ids: string[]; any: boolean }> = [];
  let current: { ids: string[]; any: boolean; last: SkillHit } | null = null;
  for (const hit of kept) {
    const between = current ? folded.slice(current.last.end, hit.start) : "";
    if (current && (LIST_SEPARATOR.test(between) || OR_SEPARATOR.test(between))) {
      if (OR_SEPARATOR.test(between)) current.any = true;
      if (!current.ids.includes(hit.id)) current.ids.push(hit.id);
      current.last = hit;
      continue;
    }
    if (current) groups.push({ ids: current.ids, any: current.any });
    current = { ids: [hit.id], any: false, last: hit };
  }
  if (current) groups.push({ ids: current.ids, any: current.any });

  const units: Array<{ ids: string[]; any: boolean }> = [];
  for (const group of groups) {
    if (group.any && group.ids.length > 1) units.push(group);
    else for (const id of group.ids) units.push({ ids: [id], any: false });
  }
  // "RabbitMQ, Service Bus veya Kafka ile mesaj tabanlı mimari": the alternatives already imply the concept.
  const impliedByAlternatives = new Set(units.filter((unit) => unit.any).flatMap((unit) => [...implied(unit.ids).keys()]));
  return units.filter((unit) => unit.any || !impliedByAlternatives.has(unit.ids[0]!));
}

function cleanCompany(value: string): string | null {
  const name = value
    .replace(/\(.*?\)/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    // Keep a final dot: it belongs to "A.Ş." or "Inc.".
    .replace(/[,;:]+$/, "");
  if (name.length < 2 || name.length > 60) return null;
  if (/^(istanbul|ankara|izmir|remote|uzaktan|hibrit|hybrid|turkiye|türkiye|turkey)$/i.test(name)) return null;
  return name;
}

function findCompany(rawLines: string[], aboutLines: string[]): string | null {
  for (const line of rawLines.slice(0, 30)) {
    const labeled = /^(?:şirket|sirket|firma|company|employer|kurum|işveren)\s*[:：]\s*(.+)$/iu.exec(line);
    if (labeled) return cleanCompany(labeled[1]!);
  }
  for (const line of rawLines.slice(0, 3)) {
    if (jobHeading(line)) break;
    const atMatch = /\s(?:at|@)\s+(.+)$/i.exec(line);
    if (atMatch) return cleanCompany(atMatch[1]!);
    const parts = line.split(/\s+[—–|]\s+|\s+-\s+/);
    if (parts.length >= 2 && line !== rawLines[0]) {
      const candidate = cleanCompany(parts[0]!);
      if (candidate) return candidate;
    }
    if (line !== rawLines[0] && COMPANY_SUFFIX.test(line) && line.length <= 60) return cleanCompany(line);
  }
  for (const line of aboutLines) {
    const subject = /^([\p{Lu}][\p{L}\p{N}&.'’-]*(?:\s+[\p{Lu}][\p{L}\p{N}&.'’-]*){0,3})(?:,|\s+(?:is|olarak|bir|şirketi|firmasi|firması)\b)/u.exec(line);
    if (subject) return cleanCompany(subject[1]!);
  }
  return null;
}

function findTitle(rawLines: string[]): string | null {
  for (const line of rawLines.slice(0, 30)) {
    const labeled = /^(?:pozisyon|position|job title|ünvan|unvan|rol|role|başlık)\s*[:：]\s*(.+)$/iu.exec(line);
    if (labeled) return labeled[1]!.trim();
  }
  const first = rawLines[0];
  if (!first || jobHeading(first) || first.length > 90 || /[.!?]$/.test(first)) return null;
  return first.replace(/\s+(?:at|@)\s+.+$/i, "").trim();
}

export function buildJobProfile(text: string): JobProfile {
  const language = detectLanguage(text);
  const match = createMatcher(text);
  const lines = splitJob(text);
  const rawLines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  const structured = lines.some((line) => line.section === "required" || line.section === "responsibilities" || line.section === "preferred");

  const title = findTitle(rawLines);
  const about = lines.filter((line) => line.section === "about").map((line) => line.text);
  const company = findCompany(rawLines, about.length ? about : rawLines.slice(1, 6));

  const unitMap = new Map<string, Unit>();
  const statements: Statement[] = [];
  const languages: LanguageRequirement[] = [];
  const requirementLines: string[] = [];
  let order = 0;

  lines.forEach((line, position) => {
    // The first header lines are the title and company, not requirements.
    if (line.section === "header" && position < 2) return;
    const importance = sectionImportance(line.section, line.text, structured);
    if (!importance) return;
    requirementLines.push(line.text);
    const hits = match(line.text);

    for (const unit of unitsFromLine(line.text, hits)) {
      const key = [...unit.ids].sort().join("|");
      const existing = unitMap.get(key);
      if (!existing) unitMap.set(key, { key, ids: unit.ids, any: unit.any, importance, line: line.text, order: order++ });
      else if (IMPORTANCE_RANK[importance] > IMPORTANCE_RANK[existing.importance]) existing.importance = importance;
    }

    const spoken = hits.filter((hit) => SKILL_BY_ID.get(hit.id)?.cat === "spoken");
    spoken.forEach((hit, index) => {
      const to = index + 1 < spoken.length ? spoken[index + 1]!.start : line.text.length;
      const level = levelIn(line.text.slice(Math.max(0, hit.start - 30), to));
      if (!languages.some((item) => item.id === hit.id)) languages.push({ id: hit.id, level, explicit: true, line: line.text });
    });

    if (line.text.length >= 12) {
      for (const sentence of splitSentences(line.text)) {
        if (sentence.length < 12) continue;
        statements.push({ text: sentence, importance, skills: [...new Set(match(sentence).map((hit) => hit.id))] });
      }
    }
  });

  // A skill that is required and also a listed alternative elsewhere stays required on its own.
  const units = [...unitMap.values()].sort((a, b) => a.order - b.order);

  if (languages.length === 0) {
    // No language named: the posting's own language is the working language.
    languages.push({ id: language === "tr" ? "turkish" : "english", level: null, explicit: false, line: "" });
  }

  const minYearsSource = requirementLines.length ? requirementLines : rawLines;
  const minYears = requiredYears(minYearsSource.join("\n"));
  const minYearsLine = minYears === null ? null : (minYearsSource.find((line) => requiredYears(line) === minYears) ?? null);

  return {
    language,
    title,
    company,
    units,
    statements,
    minYears,
    minYearsLine,
    education: educationRequirement(requirementLines),
    languages,
    about,
    structured,
  };
}
