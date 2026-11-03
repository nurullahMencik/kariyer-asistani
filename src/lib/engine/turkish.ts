// Turkish case suffixes for proper names, following how the name is read aloud (TDK rule):
// "React'te", "Docker'da", "SQL'de", "Rotaport'un", "İstanbul'da", "2024'te".

type SuffixKind = "locative" | "ablative" | "dative" | "accusative" | "genitive" | "locativeKi";

const BACK = new Set(["a", "ı", "o", "u"]);
const VOWELS = new Set(["a", "e", "ı", "i", "o", "ö", "u", "ü"]);
const HARD = new Set(["f", "s", "t", "k", "ç", "ş", "h", "p"]);

// How common foreign technology words end when read in Turkish (last vowel + last sound).
const PRONUNCIATION: Record<string, string> = {
  docker: "dokır", react: "riekt", python: "paytın", azure: "ejır", angular: "angulır", flutter: "flatır",
  laravel: "laravel", github: "githab", gitlab: "gitlep", vue: "vyu", "vue.js": "vyu ceyes", "node.js": "nod ceyes",
  "next.js": "nekst ceyes", "nuxt": "nakst", kubernetes: "kubernetis", jenkins: "cenkins", jira: "cira",
  figma: "figma", excel: "eksel", linux: "linuks", swift: "svift", kotlin: "kotlin", redis: "redis",
  mongodb: "mongodibi", postgresql: "postgreskuel", mysql: "maysıkuel", terraform: "terraform", spring: "spring",
  "spring boot": "spring but", django: "cengo", kafka: "kafka", rabbitmq: "rebbitemkyu", typescript: "tayp skript",
  javascript: "cava skript", java: "cava", ".net": "dat net", "asp.net core": "asp dat net kor", "c#": "si şarp",
  google: "gugıl", microsoft: "maykrosoft", amazon: "amazın", apple: "epıl", meta: "meta", oracle: "orıkıl",
  netflix: "netfliks", spotify: "spotifay", trendyol: "trendyol", getir: "getir", hepsiburada: "hepsiburada",
};

// Turkish names of letters, for acronyms: "AWS" is read "a-ve-se", so "AWS'ye".
const LETTER_NAMES: Record<string, string> = {
  a: "a", b: "be", c: "ce", ç: "çe", d: "de", e: "e", f: "fe", g: "ge", ğ: "yumuşak ge", h: "he", ı: "ı", i: "i",
  j: "je", k: "ka", l: "le", m: "me", n: "ne", o: "o", ö: "ö", p: "pe", q: "kü", r: "re", s: "se", ş: "şe",
  t: "te", u: "u", ü: "ü", v: "ve", w: "ve", x: "iks", y: "ye", z: "ze",
};

// The Turkish reading of the last part of a number decides its suffix.
const NUMBER_WORDS: Array<[number, string]> = [
  [1000, "bin"], [100, "yüz"], [90, "doksan"], [80, "seksen"], [70, "yetmiş"], [60, "altmış"], [50, "elli"],
  [40, "kırk"], [30, "otuz"], [20, "yirmi"], [10, "on"], [9, "dokuz"], [8, "sekiz"], [7, "yedi"], [6, "altı"],
  [5, "beş"], [4, "dört"], [3, "üç"], [2, "iki"], [1, "bir"], [0, "sıfır"],
];

function numberReading(value: number): string {
  if (value === 0) return "sıfır";
  // The last non-zero component is what is heard last: 2024 → "dört", 2020 → "yirmi", 1900 → "yüz".
  if (value % 1000 === 0) return "bin";
  if (value % 100 === 0) return "yüz";
  const lastTwo = value % 100;
  if (lastTwo % 10 === 0) return NUMBER_WORDS.find(([unit]) => unit === lastTwo)![1];
  return NUMBER_WORDS.find(([unit]) => unit === value % 10)![1];
}

/** The word as it sounds in Turkish, lower case; used to pick the suffix. */
export function reading(word: string): string {
  const trimmed = word.trim();
  const lower = trimmed.toLocaleLowerCase("tr-TR");
  if (/^\d+$/.test(trimmed)) return numberReading(Number(trimmed));
  if (PRONUNCIATION[lower]) return PRONUNCIATION[lower];
  const lastWord = lower.split(/\s+/).pop() ?? lower;
  if (PRONUNCIATION[lastWord]) return PRONUNCIATION[lastWord];
  // Acronyms (2-6 capitals, no vowels pattern needed): read letter by letter.
  if (/^[A-ZÇĞİÖŞÜ]{2,6}$/.test(trimmed)) {
    const last = trimmed.slice(-1).toLocaleLowerCase("tr-TR");
    return LETTER_NAMES[last] ?? last;
  }
  return lastWord;
}

function lastVowel(sound: string): string | undefined {
  for (let index = sound.length - 1; index >= 0; index -= 1) {
    const char = sound[index]!;
    if (VOWELS.has(char)) return char;
  }
  return undefined;
}

/**
 * Adds a case suffix to a proper name with an apostrophe:
 * suffix("React", "locative") → "React'te", suffix("Docker", "locative") → "Docker'da",
 * suffix("Rotaport", "genitive") → "Rotaport'un", suffix("AWS", "dative") → "AWS'ye".
 */
export function suffix(word: string, kind: SuffixKind): string {
  const sound = reading(word).replace(/[^a-zçğıöşü]/g, "");
  const vowel = lastVowel(sound) ?? "e";
  const back = BACK.has(vowel);
  const endsWithVowel = VOWELS.has(sound.slice(-1));
  const hard = HARD.has(sound.slice(-1));
  const round = vowel === "o" || vowel === "u" || vowel === "ö" || vowel === "ü";
  // Four-way vowel (ı, i, u, ü) for accusative/genitive.
  const high = back ? (round ? "u" : "ı") : round ? "ü" : "i";
  const low = back ? "a" : "e";

  let ending: string;
  switch (kind) {
    case "locative":
      ending = `${hard ? "t" : "d"}${low}`;
      break;
    case "locativeKi":
      ending = `${hard ? "t" : "d"}${low}ki`;
      break;
    case "ablative":
      ending = `${hard ? "t" : "d"}${low}n`;
      break;
    case "dative":
      ending = endsWithVowel ? `y${low}` : low;
      break;
    case "accusative":
      ending = endsWithVowel ? `y${high}` : high;
      break;
    case "genitive":
      ending = endsWithVowel ? `n${high}n` : `${high}n`;
      break;
  }
  return `${word}'${ending}`;
}

/** True when a name is safe to inflect (letters, digits and spaces only, not a URL). */
export function canInflect(name: string): boolean {
  return /^[\p{L}\p{N} .&#+-]{1,60}$/u.test(name) && !/[./]\w/.test(name.replace(/\.(js|net)\b/gi, ""));
}
