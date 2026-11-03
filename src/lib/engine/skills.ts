import raw from "./data/skills.json";
import { fold, stripApostropheSuffixes } from "./text";

export type SkillCategory =
  | "language"
  | "frontend"
  | "backend"
  | "mobile"
  | "database"
  | "cloud"
  | "devops"
  | "data"
  | "testing"
  | "tool"
  | "method"
  | "design"
  | "security"
  | "soft"
  | "business"
  | "spoken"
  | "cert";

export interface Skill {
  id: string;
  name: string;
  nameTr?: string;
  cat: SkillCategory;
  syn: string[];
  imp?: string[];
  rel?: string[];
  lvl?: 1 | 2 | 3;
  res?: string;
  tip?: { tr: string; en: string };
}

export const SKILLS: readonly Skill[] = (raw as { skills: Skill[] }).skills;
export const SKILL_BY_ID: ReadonlyMap<string, Skill> = new Map(SKILLS.map((skill) => [skill.id, skill]));

export function skill(id: string): Skill {
  const found = SKILL_BY_ID.get(id);
  if (!found) throw new Error(`Unknown skill: ${id}`);
  return found;
}

export function skillName(id: string, locale: "tr" | "en"): string {
  const entry = skill(id);
  return locale === "tr" && entry.nameTr ? entry.nameTr : entry.name;
}

/**
 * The skill name as it reads in the middle of a sentence: proper names and acronyms keep their
 * case ("React", "REST API"), common nouns go lower case ("sorgu optimizasyonu", "code review").
 */
export function mentionName(id: string, locale: "tr" | "en"): string {
  const entry = skill(id);
  const name = skillName(id, locale);
  // Only concepts (they have a Turkish name) are common nouns; "Microsoft Azure" or "DevOps" keep their case.
  const firstWord = name.split(/[\s/(]/)[0] ?? "";
  const commonNoun = Boolean(entry.nameTr) && /^[A-ZÇĞİÖŞÜ][a-zçğıöşü]+$/u.test(firstWord);
  if (!commonNoun) return name;
  return name[0]!.toLocaleLowerCase(locale === "tr" ? "tr-TR" : "en-US") + name.slice(1);
}

/** Categories whose skills make a gap in another category easier to close. */
export const NEIGHBOUR_CATEGORIES: Partial<Record<SkillCategory, SkillCategory[]>> = {
  cloud: ["devops"],
  devops: ["cloud", "backend"],
  backend: ["language", "database"],
  frontend: ["language", "design"],
  database: ["backend", "data"],
  data: ["language", "database"],
  mobile: ["frontend", "language"],
  testing: ["testing", "devops"],
  security: ["devops", "backend"],
  method: ["method", "soft"],
};

// ----------------------------------------------------------------------------- compiled patterns

interface Pattern {
  skillId: string;
  /** "folded": matched on folded text; "exact"/"regex": on the original (suffix-stripped) text. */
  kind: "folded" | "exact" | "regex";
  regex: RegExp;
  /** Cheap substring that must be present in the folded document for the pattern to be tried. */
  anchor: string | null;
}

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

function foldedPattern(synonym: string): { source: string; anchor: string | null } {
  const star = synonym.endsWith("*");
  const body = fold(star ? synonym.slice(0, -1) : synonym).trim();
  const parts = body.split(/\s+/).map(escape);
  let source = parts.join("[\\s-]+");
  const startsAlnum = /^[a-z0-9]/.test(body);
  const endsAlnum = /[a-z0-9]$/.test(body);
  if (startsAlnum) source = `(?<![a-z0-9])${source}`;
  else source = `(?<![a-z0-9])${source}`;
  if (star) source += "[a-z]*";
  source += endsAlnum || star ? "(?![a-z0-9])" : "(?![a-z0-9#+])";
  const runs = body.match(/[a-z0-9]{2,}/g);
  const anchor = runs ? runs.reduce((a, b) => (b.length > a.length ? b : a)) : null;
  return { source, anchor };
}

function exactPattern(form: string): string {
  const star = form.endsWith("*");
  const body = star ? form.slice(0, -1) : form;
  let source = body.trim().split(/\s+/).map(escape).join("\\s+");
  source = `(?<![\\p{L}\\p{N}])${source}`;
  if (star) source += "\\p{L}*";
  return `${source}(?![\\p{L}\\p{N}])`;
}

const PATTERNS: Pattern[] = SKILLS.flatMap((entry) =>
  entry.syn.map((synonym): Pattern => {
    if (synonym.startsWith("~")) {
      return { skillId: entry.id, kind: "regex", regex: new RegExp(synonym.slice(1), "gu"), anchor: null };
    }
    if (synonym.startsWith("=")) {
      return { skillId: entry.id, kind: "exact", regex: new RegExp(exactPattern(synonym.slice(1)), "gu"), anchor: null };
    }
    const { source, anchor } = foldedPattern(synonym);
    return { skillId: entry.id, kind: "folded", regex: new RegExp(source, "g"), anchor };
  }),
);

export interface SkillHit {
  id: string;
  start: number;
  end: number;
}

/**
 * A matcher bound to one document: patterns whose anchor does not occur anywhere in the
 * document are skipped, so matching each sentence only runs the few relevant patterns.
 */
export function createMatcher(document: string) {
  const foldedDocument = fold(stripApostropheSuffixes(document));
  const candidates = PATTERNS.filter((pattern) => pattern.anchor === null || foldedDocument.includes(pattern.anchor));

  return function match(text: string): SkillHit[] {
    const original = stripApostropheSuffixes(text);
    const folded = fold(original);
    const hits: SkillHit[] = [];
    for (const pattern of candidates) {
      const target = pattern.kind === "folded" ? folded : original;
      pattern.regex.lastIndex = 0;
      for (const found of target.matchAll(pattern.regex)) {
        const start = found.index ?? 0;
        hits.push({ id: pattern.skillId, start, end: start + found[0].length });
      }
    }
    return resolveOverlaps(hits);
  };
}

/**
 * Longest match wins: "React Native" hides "React", "SQL Server" hides "SQL", "Node.js" hides
 * "js". Hits on exactly the same span are all kept ("C/C++" is both C and C++).
 */
export function resolveOverlaps(hits: SkillHit[]): SkillHit[] {
  const sorted = [...hits].sort((a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start || a.id.localeCompare(b.id));
  const accepted: SkillHit[] = [];
  for (const hit of sorted) {
    // Hidden only when it lies inside a longer hit; partly overlapping hits are both kept
    // ("dijital pazarlama alanında" is digital marketing and marketing).
    const blocked = accepted.some(
      (other) => other.start <= hit.start && hit.end <= other.end && !(other.start === hit.start && other.end === hit.end),
    );
    const duplicate = accepted.some((other) => other.id === hit.id && other.start === hit.start);
    if (!blocked && !duplicate) accepted.push(hit);
  }
  return accepted.sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
}

/** All skills implied by a set of skills (Next.js → React → JavaScript), with the skill that implies each. */
export function implied(ids: Iterable<string>): Map<string, string> {
  const result = new Map<string, string>();
  const queue = [...ids].map((id) => ({ id, via: id }));
  const direct = new Set(queue.map((item) => item.id));
  while (queue.length > 0) {
    const { id, via } = queue.shift()!;
    for (const next of SKILL_BY_ID.get(id)?.imp ?? []) {
      if (direct.has(next) || result.has(next)) continue;
      result.set(next, via);
      queue.push({ id: next, via });
    }
  }
  return result;
}
