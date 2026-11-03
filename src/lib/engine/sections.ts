import { fold, isBulletLine, stripBullet } from "./text";

// Section headings in Turkish and English. A heading is a short line that matches one of
// these (optionally ending with ":"), so "DENEYİM", "İş Deneyimi:" and "Work Experience" all work.

export type CvSection =
  | "header"
  | "summary"
  | "experience"
  | "education"
  | "skills"
  | "projects"
  | "languages"
  | "certifications"
  | "other";

export type JobSection = "header" | "about" | "responsibilities" | "required" | "preferred" | "benefits" | "other";

const CV_HEADINGS: Array<[CvSection, RegExp]> = [
  ["summary", /^(ozet|hakkimda|profil|kariyer hedefi|kariyer ozeti|profesyonel ozet|summary|profile|about me|professional summary|objective|career objective)$/],
  ["experience", /^(deneyim|is deneyimi|is deneyimleri|deneyimler|profesyonel deneyim|calisma gecmisi|is gecmisi|experience|work experience|professional experience|employment history|employment|career history|staj(lar)?|staj deneyimi|internships?)$/],
  ["education", /^(egitim|egitim bilgileri|egitim gecmisi|ogrenim|ogrenim durumu|education|academic background|academic history|qualifications)$/],
  ["skills", /^(beceriler|yetenekler|yetkinlikler|teknik beceriler|teknik yetkinlikler|teknik yetenekler|bilgisayar becerileri|uzmanlik alanlari|skills|technical skills|core skills|key skills|competencies|core competencies|tech stack|teknolojiler|technologies|tools)$/],
  ["projects", /^(projeler|kisisel projeler|projects|personal projects|side projects|portfolyo|portfolio|acik kaynak|open source)$/],
  ["languages", /^(diller|yabanci dil|yabanci diller|dil bilgisi|languages|language skills)$/],
  ["certifications", /^(sertifikalar|sertifika|sertifikalar ve kurslar|kurslar|egitimler ve sertifikalar|certifications|certificates|licenses|licenses & certifications|courses|training)$/],
  ["other", /^(referanslar|references|hobiler|ilgi alanlari|interests|hobbies|odul(ler)?|awards|gonullu calismalar|volunteering|yayinlar|publications)$/],
];

const JOB_HEADINGS: Array<[JobSection, RegExp]> = [
  ["about", /^(hakkimizda|sirket hakkinda|biz kimiz|about us|about the company|who we are|company|sirketimiz|ekibimiz|about the team|the team)$/],
  ["responsibilities", /^(sorumluluklar|is tanimi|gorev tanimi|gorevler|neler yapacaksin|rolun ozeti|rol|pozisyon|responsibilities|what you will do|what you'll do|the role|role|your role|job description|key responsibilities|duties|is ozeti)$/],
  ["required", /^(aranan nitelikler|genel nitelikler|nitelikler|aradigimiz nitelikler|aradigimiz ozellikler|beklentilerimiz|gereksinimler|zorunlu|olmazsa olmazlar|requirements|qualifications|required qualifications|minimum qualifications|what we are looking for|what we're looking for|what you bring|must have|must-have|you have|who you are|skills|required skills|is gereklilikleri)$/],
  ["preferred", /^(tercih sebebi|tercih sebepleri|tercih nedeni|artilar|arti|arti olarak|olsa iyi olur|preferred|preferred qualifications|nice to have|nice-to-have|bonus|bonus points|pluses|plus|good to have|it's a plus)$/],
  ["benefits", /^(sunduklarimiz|yan haklar|neler sunuyoruz|olanaklar|calisma kosullari|benefits|perks|what we offer|we offer|compensation|why join us|neden biz)$/],
];

function headingKey(line: string): string | null {
  const clean = stripBullet(line).replace(/[:：]\s*$/, "").trim();
  if (!clean || clean.length > 48 || /[.!?]$/.test(clean)) return null;
  if (isBulletLine(line)) return null;
  return fold(clean).replace(/[^a-z0-9&' +-]/g, "").replace(/\s+/g, " ").trim();
}

export function cvHeading(line: string): CvSection | null {
  const key = headingKey(line);
  if (!key) return null;
  for (const [section, pattern] of CV_HEADINGS) if (pattern.test(key)) return section;
  return null;
}

export function jobHeading(line: string): JobSection | null {
  const key = headingKey(line);
  if (!key) return null;
  for (const [section, pattern] of JOB_HEADINGS) if (pattern.test(key)) return section;
  return null;
}

export interface SectionLine<S extends string> {
  text: string;
  section: S;
  index: number;
  bullet: boolean;
}

/** Labels every non-empty, non-heading line with the section it belongs to. */
export function splitSections<S extends string>(text: string, heading: (line: string) => S | null, initial: S): SectionLine<S>[] {
  const result: SectionLine<S>[] = [];
  let current = initial;
  text.split("\n").forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) return;
    const found = heading(line);
    if (found) {
      current = found;
      return;
    }
    // "Beceriler: React, Node.js" — heading and content on one line.
    const inline = /^([^:]{2,40}):\s*(.+)$/.exec(line);
    if (inline) {
      const inlineSection = heading(inline[1]!);
      if (inlineSection) {
        result.push({ text: inline[2]!.trim(), section: inlineSection, index, bullet: false });
        return;
      }
    }
    result.push({ text: stripBullet(line), section: current, index, bullet: isBulletLine(rawLine) });
  });
  return result;
}

export function splitCv(text: string): SectionLine<CvSection>[] {
  return splitSections(text, cvHeading, "header");
}

export function splitJob(text: string): SectionLine<JobSection>[] {
  return splitSections(text, jobHeading, "header");
}
