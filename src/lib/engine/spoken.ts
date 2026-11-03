import { fold } from "./text";

export const CEFR = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type Cefr = (typeof CEFR)[number];

export function cefrIndex(level: Cefr): number {
  return CEFR.indexOf(level);
}

// Words that describe a level, folded. Order matters: the first match wins.
const LEVEL_WORDS: Array<[Cefr, RegExp]> = [
  ["C2", /\b(ana ?dil\w*|anadil\w*|native|mother tongue|bilingual|iki dilli)\b/],
  ["C1", /\b(akici|fluent|fluency|ileri\w*|advanced|profesyonel calisma|professional working|full professional|cok iyi|excellent|proficient|yetkin)\b/],
  ["B2", /\b(iyi derece\w*|iyi seviye\w*|iyi duzey\w*|upper[- ]intermediate|good|iyi)\b/],
  ["B1", /\b(orta\w*|intermediate|conversational|working knowledge)\b/],
  ["A2", /\b(baslangic|temel|beginner|basic|elementary)\b/],
];

/** Level from an exam score in the same line: IELTS 7.0, TOEFL 100, YDS 85. */
function examLevel(folded: string): Cefr | null {
  const ielts = /ielts\D{0,12}(\d(?:[.,]\d)?)/.exec(folded);
  if (ielts) {
    const score = Number(ielts[1]!.replace(",", "."));
    return score >= 8 ? "C2" : score >= 7 ? "C1" : score >= 5.5 ? "B2" : score >= 4 ? "B1" : "A2";
  }
  const toefl = /toefl\D{0,12}(\d{2,3})/.exec(folded);
  if (toefl) {
    const score = Number(toefl[1]);
    return score >= 110 ? "C2" : score >= 95 ? "C1" : score >= 72 ? "B2" : score >= 42 ? "B1" : "A2";
  }
  const yds = /(yds|yokdil|kpds|uds)\D{0,12}(\d{2,3})/.exec(folded);
  if (yds) {
    const score = Number(yds[2]);
    return score >= 90 ? "C2" : score >= 80 ? "C1" : score >= 60 ? "B2" : score >= 40 ? "B1" : "A2";
  }
  return null;
}

/**
 * The CEFR level stated in a line about a language: "İngilizce (B2)", "English: C1",
 * "İleri düzey İngilizce", "native", "IELTS 7.5". Null when the line gives no level.
 */
export function levelIn(line: string): Cefr | null {
  const folded = fold(line);
  const explicit = /(?<![a-z0-9])([abc][12])(?![0-9])/.exec(folded);
  if (explicit) return explicit[1]!.toUpperCase() as Cefr;
  const exam = examLevel(folded);
  if (exam) return exam;
  for (const [level, pattern] of LEVEL_WORDS) if (pattern.test(folded)) return level;
  return null;
}
