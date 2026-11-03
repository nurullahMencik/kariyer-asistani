import { fold } from "./text";

// Months in Turkish and English (folded), 1-based.
const MONTHS: Record<string, number> = {
  ocak: 1, oca: 1, january: 1, jan: 1,
  subat: 2, sub: 2, february: 2, feb: 2,
  mart: 3, mar: 3, march: 3,
  nisan: 4, nis: 4, april: 4, apr: 4,
  mayis: 5, may: 5,
  haziran: 6, haz: 6, june: 6, jun: 6,
  temmuz: 7, tem: 7, july: 7, jul: 7,
  agustos: 8, agu: 8, aug: 8, august: 8,
  eylul: 9, eyl: 9, september: 9, sep: 9, sept: 9,
  ekim: 10, eki: 10, october: 10, oct: 10,
  kasim: 11, kas: 11, november: 11, nov: 11,
  aralik: 12, ara: 12, december: 12, dec: 12,
};

const PRESENT = /^(gunumuz|halen|devam ediyor|devam|simdi|su an|present|current|currently|now|today|ongoing)$/;

const MONTH_WORD = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join("|");
// One side of a range: "Mart 2024", "03/2024", "03.2024", "2024-03", "2024", "Günümüz".
const POINT = `(?:(?:${MONTH_WORD})\\.?\\s+\\d{4}|\\d{1,2}[./]\\d{4}|\\d{4}[-/.]\\d{1,2}|\\d{4}|gunumuz|halen|devam ediyor|present|current|now|today|simdi)`;
const RANGE = new RegExp(`(?<![a-z0-9])(${POINT}|(?:${MONTH_WORD}))\\s*(?:-|–|—|to|until|ile|\\.\\.)\\s*(${POINT})`, "g");

export interface MonthPoint {
  year: number;
  month: number;
}

export interface DateRange {
  start: MonthPoint;
  end: MonthPoint;
  /** True when the end is "present". */
  ongoing: boolean;
  /** The original text of the range, for evidence. */
  text: string;
}

function parsePoint(raw: string, now: MonthPoint, fallbackYear?: number, isEnd = false): MonthPoint | "present" | null {
  const value = raw.trim().replace(/\.$/, "");
  if (PRESENT.test(value)) return "present";
  let match = /^([a-z]+)\.?\s+(\d{4})$/.exec(value);
  if (match && MONTHS[match[1]!]) return { year: Number(match[2]), month: MONTHS[match[1]!]! };
  match = /^(\d{1,2})[./](\d{4})$/.exec(value);
  if (match) return { year: Number(match[2]), month: Math.min(12, Math.max(1, Number(match[1]))) };
  match = /^(\d{4})[-/.](\d{1,2})$/.exec(value);
  if (match) return { year: Number(match[1]), month: Math.min(12, Math.max(1, Number(match[2]))) };
  match = /^(\d{4})$/.exec(value);
  // A bare year: from January when it starts a range, until December (or now) when it ends one.
  if (match) {
    const year = Number(match[1]);
    if (!isEnd) return { year, month: 1 };
    return year === now.year ? { year, month: now.month } : { year, month: 12 };
  }
  if (MONTHS[value] && fallbackYear) return { year: fallbackYear, month: MONTHS[value]! };
  return null;
}

const toIndex = (point: MonthPoint) => point.year * 12 + (point.month - 1);

/** Finds date ranges in a line: "Mart 2024 – Günümüz", "Haziran – Eylül 2021", "2018 - 2022", "Jan 2020 to Present". */
export function findDateRanges(line: string, now: MonthPoint): DateRange[] {
  const folded = fold(line);
  const ranges: DateRange[] = [];
  for (const match of folded.matchAll(RANGE)) {
    const endRaw = match[2]!;
    const end = parsePoint(endRaw, now, undefined, true);
    const endYear = end === "present" ? now.year : end?.year;
    const start = parsePoint(match[1]!, now, endYear);
    if (!start || start === "present" || !end) continue;
    const endPoint = end === "present" ? now : end;
    if (start.year < 1960 || endPoint.year > now.year + 1 || toIndex(endPoint) < toIndex(start)) continue;
    ranges.push({ start, end: endPoint, ongoing: end === "present", text: line.slice(match.index, (match.index ?? 0) + match[0].length) });
  }
  return ranges;
}

/** Months covered by a set of ranges, overlaps counted once; both ends inclusive. */
export function totalMonths(ranges: readonly DateRange[]): number {
  const intervals = ranges
    .map((range) => [toIndex(range.start), toIndex(range.end)] as const)
    .sort((a, b) => a[0] - b[0]);
  let total = 0;
  let current: [number, number] | null = null;
  for (const [start, end] of intervals) {
    if (!current) current = [start, end];
    else if (start <= current[1] + 1) current[1] = Math.max(current[1], end);
    else {
      total += current[1] - current[0] + 1;
      current = [start, end];
    }
  }
  if (current) total += current[1] - current[0] + 1;
  return total;
}

const INTERNSHIP = /\b(staj|stajyer|stajyeri|intern|internship|trainee|cirak)\b/;

export function isInternship(line: string): boolean {
  return INTERNSHIP.test(fold(line));
}

// ----------------------------------------------------------------------------- required years

const NUMBER_WORDS: Record<string, number> = {
  bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
};
const NUM = `(\\d{1,2}|${Object.keys(NUMBER_WORDS).join("|")})`;
const YEARS = "(?:yil|yillik|sene|years?|yrs?)";

// "3-5 yıl": the lower bound is the requirement; ranges are read first and removed.
const RANGE_PATTERN = new RegExp(`${NUM}\\s*(?:-|–|ila|to)\\s*\\d{1,2}\\s*${YEARS}`, "g");

const REQUIRED_PATTERNS: RegExp[] = [
  new RegExp(`(?:en az|minimum|asgari|at least|min\\.?)\\s*${NUM}\\s*\\+?\\s*${YEARS}`, "g"),
  new RegExp(`${NUM}\\s*\\+\\s*${YEARS}`, "g"),
  new RegExp(`${NUM}\\s*${YEARS}\\s*(?:ve uzeri|ve daha fazla|veya daha fazla|or more|plus)`, "g"),
  new RegExp(`${NUM}\\s*${YEARS}(?:dan|den)?\\s*(?:fazla)`, "g"),
  new RegExp(`${NUM}\\s*${YEARS}\\s*(?:is\\s+)?(?:deneyim|tecrube|experience)`, "g"),
];

function toNumber(token: string): number {
  return /^\d+$/.test(token) ? Number(token) : (NUMBER_WORDS[token] ?? 0);
}

/**
 * Minimum years of experience a posting asks for: "en az 5 yıl", "3+ years",
 * "5 yıl ve üzeri", "at least five years", "3-5 yıl" (→ 3). Returns the largest found, or null.
 */
export function requiredYears(text: string): number | null {
  let folded = fold(text);
  let best: number | null = null;
  const consider = (years: number) => {
    if (years > 0 && years <= 25 && (best === null || years > best)) best = years;
  };
  for (const match of folded.matchAll(RANGE_PATTERN)) consider(toNumber(match[1]!));
  folded = folded.replace(RANGE_PATTERN, " ");
  for (const pattern of REQUIRED_PATTERNS) {
    pattern.lastIndex = 0;
    for (const match of folded.matchAll(pattern)) {
      consider(toNumber(match[1]!));
    }
  }
  return best;
}

/** "4 yıllık deneyime sahip", "5+ years of experience" in a CV summary, as a fallback when there are no dates. */
export function claimedYears(text: string): number | null {
  const folded = fold(text);
  const match = new RegExp(`${NUM}\\s*\\+?\\s*${YEARS}\\s*(?:of\\s+)?(?:is\\s+)?(?:deneyim|tecrube|experience)`).exec(folded);
  return match ? toNumber(match[1]!) : null;
}
