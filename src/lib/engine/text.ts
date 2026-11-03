// Turkish-aware text utilities shared by the whole engine. Everything here is pure and
// deterministic: the same input always gives the same output.

/**
 * Folds text for matching: Turkish dotted/dotless i (İ, I, ı → i), diacritics removed
 * (ç→c, ğ→g, ö→o, ş→s, ü→u, â→a), lower case, typographic quotes unified.
 * "Yapay Zekâ" → "yapay zeka", "LINUX" → "linux", "İŞ" → "is".
 */
export function fold(text: string): string {
  return text
    .replace(/[İIı]/g, "i")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’‘`´]/g, "'");
}

/**
 * Removes Turkish case suffixes written after an apostrophe: "React'te" → "React",
 * "Docker'ı" → "Docker", "SQL'e" → "SQL", "Node.js'te" → "Node.js", "2024'te" → "2024".
 * Works on original or folded text; the apostrophe must follow a letter, digit or symbol.
 */
export function stripApostropheSuffixes(text: string): string {
  return text.replace(/([\p{L}\p{N}#+.)])['’‘`´]\p{L}{1,8}/gu, "$1");
}

/** fold + apostrophe suffix removal: the canonical form used for dictionary matching. */
export function matchForm(text: string): string {
  return fold(stripApostropheSuffixes(text));
}

// Light Turkish suffix stripping for lexical similarity (not for dictionary matching).
const TR_SUFFIXES = [
  "lerinden", "larindan", "lerinde", "larinda", "lerini", "larini", "lerine", "larina", "lerin", "larin",
  "leri", "lari", "ler", "lar", "sinde", "sinda", "inde", "inda", "sini", "sina", "deki", "daki", "teki", "taki",
  "den", "dan", "ten", "tan", "nde", "nda", "de", "da", "te", "ta", "yi", "yu", "si", "su", "in", "un", "nin", "nun",
];

/** Very light stemmer for folded Turkish/English tokens (keeps at least 4 characters). */
export function stem(token: string): string {
  if (token.length <= 4 || /[0-9#+.]/.test(token)) return token;
  for (const suffix of TR_SUFFIXES) {
    if (token.endsWith(suffix) && token.length - suffix.length >= 4) return token.slice(0, -suffix.length);
  }
  if (token.endsWith("ing") && token.length > 6) return token.slice(0, -3);
  if (token.endsWith("ies") && token.length > 5) return `${token.slice(0, -3)}y`;
  if (token.endsWith("es") && token.length > 5) return token.slice(0, -2);
  if (token.endsWith("s") && token.length > 4 && !token.endsWith("ss")) return token.slice(0, -1);
  return token;
}

const STOPWORDS = new Set(
  (
    "ve veya ile icin bir bu su o da de ki mi ne gibi olarak olan en cok daha her tum ancak ama fakat " +
    "ise kadar sonra once uzerinde icinde ayrica hem sahip olmak yapmak etmek icin biz siz ben " +
    "the a an and or of to in on for with at by from as is are be was were this that these those it its " +
    "you your we our they their have has had will would can could should may must not no yes also into " +
    "about over under using use used across within than then such per via etc"
  ).split(/\s+/),
);

/** Folded, stemmed content tokens of a text (stopwords and 1-letter tokens dropped). */
export function contentTokens(text: string): string[] {
  const tokens = matchForm(text).match(/[a-z0-9#+]+(?:[.-][a-z0-9#+]+)*/g) ?? [];
  return tokens.filter((token) => token.length > 1 && !STOPWORDS.has(token)).map(stem);
}

// ----------------------------------------------------------------------------- lines and sentences

const BULLET = /^\s*(?:[-•*▪◦·–—►✓✔➢>]|\d{1,2}[.)])\s+/;

export function isBulletLine(line: string): boolean {
  return BULLET.test(line);
}

export function stripBullet(line: string): string {
  return line.replace(BULLET, "").trim();
}

export function lines(text: string): string[] {
  return text.split(/\n/).map((line) => line.trim());
}

// Abbreviations after which a period does not end a sentence.
const ABBREVIATIONS = /(?:\b(?:vb|vs|örn|ör|bkz|yy|dr|prof|doç|av|mr|mrs|ms|inc|ltd|şti|co|corp|e\.g|i\.e|etc|no|vol|st|jr|sr)\.)$/i;

/**
 * Splits a block into sentences without breaking "Node.js", "ASP.NET", "3.5" or "vb.".
 * A sentence ends at . ! ? followed by whitespace and an upper-case letter, digit or quote.
 */
export function splitSentences(block: string): string[] {
  const parts: string[] = [];
  let start = 0;
  for (let index = 0; index < block.length; index += 1) {
    const char = block[index];
    if (char !== "." && char !== "!" && char !== "?") continue;
    const next = block[index + 1];
    if (next !== undefined && !/\s/.test(next)) continue;
    const after = block.slice(index + 1).trimStart();
    if (char === "." && ABBREVIATIONS.test(block.slice(start, index + 1))) continue;
    if (after === "" || /^[\p{Lu}\p{N}"“(]/u.test(after)) {
      const sentence = block.slice(start, index + 1).trim();
      if (sentence) parts.push(sentence);
      start = index + 1;
    }
  }
  const rest = block.slice(start).trim();
  if (rest) parts.push(rest);
  return parts;
}

// ----------------------------------------------------------------------------- language and casing

const TR_HINTS = /\b(ve|ile|için|bir|olarak|deneyim|yıl|üniversite|geliştirdim|yaptım|aranan|nitelikler|sorumluluklar|tercih|en az)\b|[ğışçöüİĞŞ]/giu;
const EN_HINTS = /\b(and|with|for|the|of|experience|years|university|developed|built|requirements|responsibilities|preferred|at least)\b/gi;

/** Rough language detection for a document: Turkish if it has more Turkish cues than English ones. */
export function detectLanguage(text: string): "tr" | "en" {
  const tr = text.match(TR_HINTS)?.length ?? 0;
  const en = text.match(EN_HINTS)?.length ?? 0;
  return tr >= en ? "tr" : "en";
}

/** "ELİF KAYA" → "Elif Kaya", "jane DOE" → "Jane Doe" (Turkish-aware case mapping). */
export function titleCase(value: string, locale: "tr" | "en" = "tr"): string {
  const tag = locale === "tr" ? "tr-TR" : "en-US";
  return value
    .split(/(\s+|-)/)
    .map((part) => (/^\s+$|^-$/.test(part) || !part ? part : part[0]!.toLocaleUpperCase(tag) + part.slice(1).toLocaleLowerCase(tag)))
    .join("");
}

/** Shortens a sentence for display, cutting at a word boundary. */
export function clip(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[,;:]$/, "")}…`;
}

/** Joins a list for prose: "A, B ve C" / "A, B and C". */
export function joinList(items: readonly string[], locale: "tr" | "en"): string {
  if (items.length <= 1) return items[0] ?? "";
  const last = items[items.length - 1];
  return `${items.slice(0, -1).join(", ")} ${locale === "tr" ? "ve" : "and"} ${last}`;
}

/** Stable 32-bit FNV-1a hash, used to pick text variants deterministically. */
export function hash(value: string): number {
  let result = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 0x01000193);
  }
  return result >>> 0;
}

/** Deterministic pseudo-random generator (mulberry32) seeded from a string. */
export function seeded(seed: string): () => number {
  let state = hash(seed);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function lowerFirst(value: string, locale: "tr" | "en"): string {
  if (!value) return value;
  return value[0]!.toLocaleLowerCase(locale === "tr" ? "tr-TR" : "en-US") + value.slice(1);
}

export function upperFirst(value: string, locale: "tr" | "en"): string {
  if (!value) return value;
  return value[0]!.toLocaleUpperCase(locale === "tr" ? "tr-TR" : "en-US") + value.slice(1);
}
