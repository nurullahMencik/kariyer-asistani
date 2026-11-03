import { claimedYears, findDateRanges, isInternship, totalMonths, type DateRange, type MonthPoint } from "./experience";
import { educationLevel, fieldGroups, type EducationLevel, type FieldGroup } from "./education";
import { splitCv, type CvSection } from "./sections";
import { createMatcher, implied, SKILL_BY_ID, type SkillHit } from "./skills";
import { levelIn, type Cefr } from "./spoken";
import { clip, detectLanguage, fold, splitSentences, titleCase } from "./text";

/** One sentence of the CV, the unit used for evidence and similarity. */
export interface Evidence {
  id: number;
  text: string;
  section: CvSection;
  bullet: boolean;
  line: number;
  /** Company of the experience entry this sentence belongs to, if any. */
  company?: string | undefined;
  skills: string[];
  hasNumber: boolean;
}

export interface ExperienceEntry {
  title: string;
  company: string;
  range: DateRange;
  internship: boolean;
  line: string;
}

export interface CvProfile {
  language: "tr" | "en";
  name: string | null;
  contact: { email: boolean; phone: boolean; linkedin: boolean; github: boolean; website: boolean };
  sections: Set<CvSection>;
  evidence: Evidence[];
  /** Skills written in the CV, with the first sentence that shows them. */
  skills: Map<string, Evidence>;
  /** Skills implied by written ones (ASP.NET Core → C#), with the skill that implies them. */
  impliedSkills: Map<string, string>;
  experience: {
    months: number;
    internshipMonths: number;
    entries: ExperienceEntry[];
    claimedYears: number | null;
  };
  education: { level: EducationLevel; fields: FieldGroup[]; line: string | null };
  languages: Map<string, { level: Cefr | null; line: string }>;
  wordCount: number;
  text: string;
}

const ROLE_WORDS =
  /(developer|gelistirici|engineer|muhendis|uzman|specialist|manager|yonetici|analyst|analist|stajyer|intern|lead|lider|designer|tasarimci|consultant|danisman|architect|mimar|direktor|director|sorumlu|assistant|asistan|coordinator|koordinator|officer|executive|temsilci|representative|programmer|programci|tester|scientist|bilimci|administrator|admin|head|owner|sahibi|founder|kurucu)/;

/** "Software Developer — Nova Dijital Çözümler, İstanbul (Mart 2024 – Günümüz)" → title and company. */
export function parseEntry(line: string, range: DateRange): { title: string; company: string } {
  const withoutDates = line.replace(range.text, "").replace(/[()[\]]/g, " ").replace(/\s+/g, " ").trim();
  const parts = withoutDates
    .split(/\s+[—–|@]\s+|\s+-\s+|\s+at\s+|,\s+/)
    .map((part) => part.trim().replace(/[,;:–—-]+$/, "").trim())
    .filter(Boolean);
  if (parts.length === 0) return { title: "", company: "" };
  if (parts.length === 1) return { title: parts[0]!, company: "" };
  const [first, second] = parts as [string, string];
  return ROLE_WORDS.test(fold(second)) && !ROLE_WORDS.test(fold(first))
    ? { title: second, company: first }
    : { title: first, company: second };
}

// A result with a number: "%38", "3x", "15'ten fazla", "10+", "2 dakikadan", "1.200 kullanıcı".
// Version numbers (".NET 8", "Java 17", "ES6") and years do not count.
const METRIC = new RegExp(
  [
    "%\\s?\\d",
    "\\d+(?:[.,]\\d+)?\\s?%",
    "\\d+(?:[.,]\\d+)?\\s?(?:x|kat|k|bin|milyon|million|m|tl|₺|\\$|€|usd|eur)\\b",
    "\\d+\\s*['’]?(?:ten|tan|den|dan)\\s+(?:fazla|az)",
    "\\d+\\+",
    "\\b(?:more than|over|at least|up to|nearly|almost)\\s+\\d+",
    "\\b\\d+(?:[.,]\\d+)?\\s+(?:kullanıcı\\w*|kullanici\\w*|users?|müşteri\\w*|musteri\\w*|customers?|kişi\\w*|kisi\\w*|people|ekip\\w*|teams?|geliştirici\\w*|gelistirici\\w*|developers?|engineers?|proje\\w*|projects?|site\\w*|sites?|sayfa\\w*|pages?|sipariş\\w*|siparis\\w*|orders?|istek\\w*|requests?|işlem\\w*|islem\\w*|transactions?|ms|sn|saniye\\w*|seconds?|dakika\\w*|minutes?|saat\\w*|hours?|gün\\w*|gun\\w*|days?|hafta\\w*|weeks?|ay\\w*|months?|adet|ürün\\w*|urun\\w*|products?|mağaza\\w*|magaza\\w*|stores?|şehir\\w*|cities|ülke\\w*|ulke\\w*|countries|stajyer\\w*|interns?|olay\\w*|events?|bileşen\\w*|bilesen\\w*|components?|servis\\w*|services?)\\b",
  ].join("|"),
  "iu",
);

export function hasMetric(sentence: string): boolean {
  return METRIC.test(sentence);
}

const NAME_LINE = /^[\p{Lu}][\p{L}'’.-]+(?:\s+[\p{Lu}][\p{L}'’.-]+){1,3}$/u;

function findName(text: string): string | null {
  for (const raw of text.split("\n").slice(0, 6)) {
    const line = raw.trim();
    if (!line || line.length > 40 || /[@\d/:|]/.test(line)) continue;
    if (NAME_LINE.test(line) || /^[\p{Lu}\s'’.-]{5,40}$/u.test(line)) {
      const words = line.split(/\s+/);
      if (words.length >= 2 && words.length <= 4) {
        const isUpper = line === line.toLocaleUpperCase("tr-TR");
        return isUpper ? titleCase(line, "tr") : line;
      }
    }
  }
  return null;
}

export function buildCvProfile(text: string, now: MonthPoint): CvProfile {
  const language = detectLanguage(text);
  const match = createMatcher(text);
  const lines = splitCv(text);
  const folded = fold(text);

  const evidence: Evidence[] = [];
  const entries: ExperienceEntry[] = [];
  const languageLines: Array<{ line: string; hits: SkillHit[] }> = [];
  let company: string | undefined;
  let educationLine: string | null = null;

  // CVs without an experience heading still list jobs: then any dated line with a role word counts.
  const hasExperienceSection = lines.some((line) => line.section === "experience");

  for (const line of lines) {
    if (line.section !== "education" && line.section !== "languages" && line.section !== "certifications") {
      const ranges = findDateRanges(line.text, now);
      const isEntry =
        ranges.length > 0 && (line.section === "experience" || (!hasExperienceSection && ROLE_WORDS.test(fold(line.text))));
      if (isEntry) {
        const range = ranges[0]!;
        const parsed = parseEntry(line.text, range);
        entries.push({ ...parsed, range, internship: isInternship(line.text), line: line.text });
        company = parsed.company || undefined;
      }
    }
    if (line.section === "education" && !educationLine && educationLevel(line.text) > 0) educationLine = line.text;

    const lineHits = match(line.text);
    if (lineHits.some((hit) => SKILL_BY_ID.get(hit.id)?.cat === "spoken")) languageLines.push({ line: line.text, hits: lineHits });

    for (const sentence of splitSentences(line.text)) {
      const hits = match(sentence);
      evidence.push({
        id: evidence.length,
        text: sentence,
        section: line.section,
        bullet: line.bullet,
        line: line.index,
        company: line.section === "experience" || !hasExperienceSection ? company : undefined,
        skills: [...new Set(hits.map((hit) => hit.id))],
        hasNumber: hasMetric(sentence),
      });
    }
  }

  // Skills written in the CV: first sentence wins, but a bullet in the experience section is
  // better evidence than a skills list, so prefer it when one exists.
  const skills = new Map<string, Evidence>();
  const rank = (item: Evidence) => (item.section === "experience" ? 0 : item.section === "projects" ? 1 : item.section === "summary" ? 2 : 3);
  for (const item of evidence) {
    for (const id of item.skills) {
      const current = skills.get(id);
      if (!current || rank(item) < rank(current)) skills.set(id, item);
    }
  }

  const languages = new Map<string, { level: Cefr | null; line: string }>();
  for (const { line, hits } of languageLines) {
    const spoken = hits.filter((hit) => SKILL_BY_ID.get(hit.id)?.cat === "spoken");
    spoken.forEach((hit, index) => {
      const previousEnd = index === 0 ? 0 : spoken[index - 1]!.end;
      const separator = Math.max(line.lastIndexOf(",", hit.start), line.lastIndexOf(";", hit.start), line.lastIndexOf("|", hit.start));
      const from = Math.max(previousEnd, separator + 1);
      const to = index + 1 < spoken.length ? spoken[index + 1]!.start : line.length;
      const level = levelIn(line.slice(from, to));
      const existing = languages.get(hit.id);
      if (!existing || (existing.level === null && level !== null)) languages.set(hit.id, { level, line: clip(line, 140) });
    });
  }

  const work = entries.filter((entry) => !entry.internship);
  const internships = entries.filter((entry) => entry.internship);

  const educationText = lines.filter((line) => line.section === "education").map((line) => line.text).join("\n");
  const level = educationLevel(educationText || (educationLine ?? ""));

  return {
    language,
    name: findName(text),
    contact: {
      email: /[\w.+-]+@[\w-]+\.[\w.-]+/.test(text),
      phone: /(\+?\d[\d\s().-]{8,}\d)/.test(text),
      linkedin: /linkedin\.com|linkedin/.test(folded),
      github: /github\.com|gitlab\.com|github:/.test(folded),
      website: /(https?:\/\/|www\.|portfolyo|portfolio|\b[a-z0-9-]+\.(?:com|net|org|dev|io|me|tech|app|com\.tr)\b(?!@))/.test(folded.replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "")),
    },
    sections: new Set(lines.map((line) => line.section)),
    evidence,
    skills,
    impliedSkills: implied(skills.keys()),
    experience: {
      months: totalMonths(work.map((entry) => entry.range)),
      internshipMonths: totalMonths(internships.map((entry) => entry.range)),
      entries,
      claimedYears: claimedYears(text),
    },
    education: { level, fields: fieldGroups(educationText), line: educationLine },
    languages,
    wordCount: text.split(/\s+/).filter(Boolean).length,
    text,
  };
}
