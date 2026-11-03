import { fold } from "./text";

export type EducationLevel = 0 | 1 | 2 | 3 | 4 | 5;
export const LEVEL_NAMES: Record<EducationLevel, { tr: string; en: string }> = {
  0: { tr: "belirtilmemiş", en: "not stated" },
  1: { tr: "lise", en: "high school" },
  2: { tr: "ön lisans", en: "associate degree" },
  3: { tr: "lisans", en: "bachelor's degree" },
  4: { tr: "yüksek lisans", en: "master's degree" },
  5: { tr: "doktora", en: "doctorate" },
};

const LEVEL_PATTERNS: Array<[EducationLevel, RegExp]> = [
  [5, /\b(doktora|phd|ph\.d|doctorate|doctoral)\b/],
  [4, /\b(yuksek lisans|master'?s?|msc|m\.sc|mba|m\.s\.|m\.a\.|yuksek muhendis)\b/],
  [2, /\b(on lisans|onlisans|associate degree|meslek yuksekokulu|myo)\b/],
  [3, /\b(lisans|bachelor'?s?|bsc|b\.sc|b\.s\.|b\.a\.|undergraduate|universite\w*|university|fakulte\w*|faculty)\b/],
  [1, /\b(lise\w*|high school)\b/],
];

/** Highest education level mentioned in a block of text (0 when none). */
export function educationLevel(text: string): EducationLevel {
  const folded = fold(text);
  // "ön lisans" and "yüksek lisans" contain "lisans"; test the bachelor pattern without them.
  const withoutCompounds = folded.replace(/on lisans|onlisans|yuksek lisans/g, " ");
  let best: EducationLevel = 0;
  for (const [level, pattern] of LEVEL_PATTERNS) {
    if (pattern.test(level === 3 ? withoutCompounds : folded)) best = Math.max(best, level) as EducationLevel;
  }
  return best;
}

export type FieldGroup = "computing" | "engineering" | "math" | "business" | "design" | "communication" | "law" | "health" | "science";

const FIELD_PATTERNS: Array<[FieldGroup, RegExp]> = [
  ["computing", /(bilgisayar|yazilim|bilisim|computer|software|information systems|information technology|yonetim bilisim|management information|data science|veri bilimi|yapay zeka|artificial intelligence|siber guvenlik|cyber security)/],
  ["engineering", /(muhendislig|engineering|elektrik|elektronik|electrical|mechanical|makine|endustri|industrial|mekatronik|mechatronics|telekomunikasyon|kontrol ve otomasyon)/],
  ["math", /(matematik|mathematics|istatistik|statistics|aktuerya|actuarial|fizik|physics)/],
  ["business", /(isletme|business|iktisat|economics|ekonomi|finans|finance|maliye|muhasebe|accounting|uluslararasi ticaret|international trade|lojistik|logistics|pazarlama|marketing|insan kaynaklari|human resources)/],
  ["design", /(grafik|graphic|tasarim|design|gorsel iletisim|visual communication|mimarlik|architecture|endustriyel tasarim)/],
  ["communication", /(iletisim|communication|halkla iliskiler|public relations|gazetecilik|journalism|reklam|advertising)/],
  ["law", /(hukuk|law|legal)/],
  ["health", /(tip fakultesi|medicine|hemsirelik|nursing|eczacilik|pharmacy|saglik|health)/],
  ["science", /(kimya|chemistry|biyoloji|biology|molekuler|molecular)/],
];

/** Groups related to each other for "X or a related field". */
export const RELATED_FIELDS: Record<FieldGroup, FieldGroup[]> = {
  computing: ["engineering", "math"],
  engineering: ["computing", "math"],
  math: ["computing", "engineering"],
  business: ["communication"],
  design: ["communication"],
  communication: ["business", "design"],
  law: [],
  health: ["science"],
  science: ["health", "math"],
};

export function fieldGroups(text: string): FieldGroup[] {
  const folded = fold(text);
  return FIELD_PATTERNS.filter(([, pattern]) => pattern.test(folded)).map(([group]) => group);
}

export interface EducationRequirement {
  level: EducationLevel;
  fields: FieldGroup[];
  relatedAccepted: boolean;
  line: string;
}

const DEGREE_CONTEXT = /(lisans|bachelor|degree|derece|mezun|graduate|universite|university|diploma|bolum|egitim|education|doktora|phd|master|yuksek lisans|bsc|msc|mba)/;

/** The education requirement of a posting, from its requirement lines. */
export function educationRequirement(lines: readonly string[]): EducationRequirement | null {
  for (const line of lines) {
    const folded = fold(line);
    if (!DEGREE_CONTEXT.test(folded)) continue;
    const level = educationLevel(line);
    if (level === 0) continue;
    return {
      level,
      fields: fieldGroups(line),
      relatedAccepted: /(ilgili|ilgili bolum|related|equivalent|benzer|ve\/veya|or similar)/.test(folded),
      line,
    };
  }
  return null;
}
