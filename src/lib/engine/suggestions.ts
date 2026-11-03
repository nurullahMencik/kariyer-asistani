import type { CvProfile, Evidence } from "./cv";
import type { Locale } from "./messages";
import { fill } from "./messages";
import { skillName } from "./skills";
import { clip, joinList } from "./text";

export interface Improvement {
  section: string;
  before: string;
  after: string;
  reason: string;
}

// ----------------------------------------------------------------------------- weak → strong verbs

const PEOPLE = /(geliştirici|gelistirici|developer|ekip|takım|takim|stajyer|intern|arkadaş|arkadas|engineer|mühendis|muhendis|team|junior|çalışan|calisan|members?)/i;

interface VerbRule {
  pattern: RegExp;
  rewrite: (sentence: string, match: RegExpExecArray) => string;
  weak: string;
}

// Turkish puts the verb at the end, so the rules replace the final verb phrase and keep the
// object and its case ending untouched ("…çalışmaları yaptım" → "…çalışmaları yürüttüm").
const TR_RULES: VerbRule[] = [
  { weak: "yaptım", pattern: /\byaptım\.?$/u, rewrite: (s) => s.replace(/\byaptım\.?$/u, "yürüttüm") },
  {
    weak: "destek oldum",
    pattern: /\bdestek oldum\.?$/u,
    rewrite: (s) => s.replace(/\bdestek oldum\.?$/u, PEOPLE.test(s) ? "rehberlik ettim" : "doğrudan katkı sağladım"),
  },
  { weak: "yardımcı oldum", pattern: /\byardımcı oldum\.?$/u, rewrite: (s) => s.replace(/\byardımcı oldum\.?$/u, "katkı sağladım") },
  { weak: "görev aldım", pattern: /\bgörev aldım\.?$/u, rewrite: (s) => s.replace(/\bgörev aldım\.?$/u, "sorumluluk üstlendim") },
  { weak: "katkıda bulundum", pattern: /\bkatkıda bulundum\.?$/u, rewrite: (s) => s.replace(/\bkatkıda bulundum\.?$/u, "doğrudan katkı sağladım") },
  { weak: "yer aldım", pattern: /\byer aldım\.?$/u, rewrite: (s) => s.replace(/\byer aldım\.?$/u, "aktif rol üstlendim") },
];

function gerund(verb: string): string {
  const lower = verb.toLowerCase();
  const irregular: Record<string, string> = { run: "running", plan: "planning", ship: "shipping", set: "setting", get: "getting", put: "putting", be: "being" };
  if (irregular[lower]) return irregular[lower];
  if (lower.endsWith("ie")) return `${lower.slice(0, -2)}ying`;
  if (lower.endsWith("e") && !lower.endsWith("ee")) return `${lower.slice(0, -1)}ing`;
  return `${lower}ing`;
}

const EN_RULES: VerbRule[] = [
  { weak: "Worked on", pattern: /^worked on\b/i, rewrite: (s) => s.replace(/^worked on\b/i, "Led") },
  {
    weak: "Helped",
    pattern: /^helped(?: to)? (\w+)/i,
    rewrite: (s, m) => s.replace(/^helped(?: to)? (\w+)/i, `Contributed to ${gerund(m[1]!)}`),
  },
  { weak: "Responsible for", pattern: /^(?:was )?responsible for\b/i, rewrite: (s) => s.replace(/^(?:was )?responsible for\b/i, "Owned") },
  { weak: "Involved in", pattern: /^(?:was )?involved in\b/i, rewrite: (s) => s.replace(/^(?:was )?involved in\b/i, "Contributed to") },
  { weak: "Participated in", pattern: /^participated in\b/i, rewrite: (s) => s.replace(/^participated in\b/i, "Contributed to") },
  { weak: "Assisted", pattern: /^assisted(?: with| in)?\b/i, rewrite: (s) => s.replace(/^assisted(?: with| in)?\b/i, "Contributed to") },
  {
    weak: "Supported",
    pattern: /^supported\b/i,
    rewrite: (s) => s.replace(/^supported\b/i, PEOPLE.test(s) ? "Mentored" : "Drove"),
  },
  { weak: "Handled", pattern: /^handled\b/i, rewrite: (s) => s.replace(/^handled\b/i, "Managed") },
  { weak: "Did", pattern: /^did\b/i, rewrite: (s) => s.replace(/^did\b/i, "Carried out") },
];

const RESULT_CLAUSE = {
  tr: (sentence: string) => `${sentence.replace(/[.;:]?\s*$/, "")}; bu sayede [ölçülebilir sonuç, ör. %X iyileşme] sağladım.`,
  en: (sentence: string) => `${sentence.replace(/[.;:]?\s*$/, "")}, achieving [measurable result, e.g. X% improvement].`,
};

const T = {
  tr: {
    experience: "Deneyim",
    projects: "Projeler",
    summary: "Özet",
    skills: "Beceriler",
    general: "Genel kontrol",
    weakReason: "“{weak}” pasif bir ifade; güçlü bir eylem fiili sahiplenmeyi gösterir. Köşeli parantezi gerçek bir sonuçla doldurun: ölçülebilir etki, işe alımcıların en çok aradığı şeydir.",
    weakReasonNumbers: "“{weak}” pasif bir ifade; güçlü bir eylem fiili, bu maddedeki somut sonucu daha görünür kılar.",
    numberReason: "Bu maddede sayı yok. Kullanıcı sayısı, süre, yüzde ya da tutar gibi bir ölçüt eklemek etkiyi somutlaştırır; köşeli parantezi gerçek değerle doldurun.",
    summaryAfter: "{years}{skills} alanlarında somut sonuçlar üreten bir profesyonelim.",
    summaryYears: "{years} yıllık deneyime sahip, ",
    summaryReason: "Özet, ilanın anahtar kelimelerini ({skills}) ilk satırda taşımalı; ATS ve işe alım uzmanı eşleşmeyi ilk saniyelerde görür.",
    keywordsReason: "İlanda geçen {list} becerileri CV'de dolaylı olarak var ({via} deneyiminiz bunları kapsıyor) ama açıkça yazılmamış. ATS bu terimleri birebir arar.",
    keywordsBefore: "Beceriler bölümü bu terimleri içermiyor.",
    contactBefore: "{present}; {missing} yok.",
    contactPresent: "{list} var",
    contactNone: "İletişim bilgisi bulunamadı",
    contactAfter: "Başlığa {list} ekleyin.",
    contactReason: "İşe alımcılar adayın profiline ve işlerine hızlıca ulaşmak ister; eksik bağlantılar ATS'de de puan kaybettirir.",
    email: "e-posta",
    phone: "telefon",
    linkedin: "LinkedIn profili",
    github: "GitHub ya da portfolyo bağlantısı",
    shortBefore: "CV yaklaşık {words} kelime; deneyimler kısa anlatılmış.",
    shortAfter: "Her rol için 3–5 madde yazın; her maddede ne yaptığınızı, hangi teknolojiyle ve hangi sonuçla yaptığınızı belirtin.",
    shortReason: "Çok kısa CV'ler ilandaki gereksinimlere kanıt sunamaz; ATS eşleşmesi de zayıf kalır.",
    longBefore: "CV yaklaşık {words} kelime; iki sayfayı aşıyor olabilir.",
    longAfter: "İlana en yakın deneyimlere odaklanın, eski ve ilgisiz maddeleri çıkararak 1–2 sayfaya indirin.",
    longReason: "İşe alımcılar bir CV'ye ortalama birkaç saniye ayırır; uzun CV'lerde en güçlü kanıtlar kaybolur.",
    datesBefore: "Deneyimlerde tarih aralığı bulunamadı.",
    datesAfter: "Her rol için “Mart 2022 – Günümüz” biçiminde başlangıç ve bitiş tarihi yazın.",
    datesReason: "Tarihler olmadan toplam deneyim hesaplanamaz; ATS ve işe alımcılar süreyi tarihlerden okur.",
    skillsBefore: "Ayrı bir “Beceriler” bölümü yok.",
    skillsAfter: "“Beceriler” başlığı altında ilandaki terimlerle eşleşen teknolojileri ve araçları gruplayarak listeleyin.",
    skillsReason: "ATS sistemleri becerileri genellikle standart başlıklar altında arar.",
  },
  en: {
    experience: "Experience",
    projects: "Projects",
    summary: "Summary",
    skills: "Skills",
    general: "General check",
    weakReason: "“{weak}” is passive; a strong action verb shows ownership. Fill the brackets with a real result: measurable impact is what recruiters look for most.",
    weakReasonNumbers: "“{weak}” is passive; a strong action verb makes the concrete result in this bullet stand out.",
    numberReason: "This bullet has no numbers. Adding a metric such as users, time, percentage or revenue makes the impact concrete; fill the brackets with the real value.",
    summaryAfter: "Professional {years}delivering concrete results with {skills}.",
    summaryYears: "with {years} years of experience, ",
    summaryReason: "The summary should carry the posting's keywords ({skills}) in its first line; recruiters and ATS filters see the match within seconds.",
    keywordsReason: "The posting's {list} are implied by your CV ({via} covers them) but not written out. ATS filters look for the exact terms.",
    keywordsBefore: "The skills section does not contain these terms.",
    contactBefore: "{present}; no {missing}.",
    contactPresent: "Has {list}",
    contactNone: "No contact details found",
    contactAfter: "Add {list} to the header.",
    contactReason: "Recruiters want to reach your profile and work quickly; missing links also cost points in ATS filters.",
    email: "email",
    phone: "phone",
    linkedin: "LinkedIn profile",
    github: "GitHub or portfolio link",
    shortBefore: "The CV is about {words} words; the experience is described briefly.",
    shortAfter: "Write 3–5 bullets per role, each saying what you did, with which technology and with what result.",
    shortReason: "Very short CVs cannot provide evidence for the posting's requirements, and ATS matching stays weak.",
    longBefore: "The CV is about {words} words and may run over two pages.",
    longAfter: "Focus on the experience closest to the posting and cut old or unrelated bullets to get to 1–2 pages.",
    longReason: "Recruiters spend seconds on a CV; in long CVs the strongest evidence gets lost.",
    datesBefore: "No date ranges were found for the experience.",
    datesAfter: "Add start and end dates such as “March 2022 – Present” to each role.",
    datesReason: "Without dates, total experience cannot be calculated; recruiters and ATS filters read tenure from dates.",
    skillsBefore: "There is no separate “Skills” section.",
    skillsAfter: "List the technologies and tools that match the posting under a “Skills” heading, grouped by type.",
    skillsReason: "ATS filters usually look for skills under standard headings.",
  },
} as const;

function sectionLabel(item: Evidence, locale: Locale): string {
  const t = T[locale];
  if (item.section === "experience") return item.company ? `${t.experience} — ${item.company}` : t.experience;
  if (item.section === "projects") return t.projects;
  if (item.section === "summary") return t.summary;
  return t.experience;
}

export interface SuggestionContext {
  cv: CvProfile;
  locale: Locale;
  /** Job skills the CV covers, most important first. */
  matchedSkillIds: string[];
  /** Job skills only implied by the CV: skill id → the CV skill that implies it. */
  impliedOnly: Array<{ id: string; via: string }>;
  /** Skill ids the posting asks for (for ranking bullets by relevance). */
  jobSkillIds: Set<string>;
  role: string | null;
  years: number | null;
}

export function suggestImprovements(context: SuggestionContext): Improvement[] {
  const { cv, locale } = context;
  const t = T[locale];
  const rules = cv.language === "tr" ? TR_RULES : EN_RULES;
  const result: Improvement[] = [];

  // Bullets most relevant to the posting first.
  const bullets = cv.evidence
    .filter((item) => (item.section === "experience" || item.section === "projects") && item.text.length >= 25)
    .map((item) => ({ item, relevance: item.skills.filter((id) => context.jobSkillIds.has(id)).length }))
    .sort((a, b) => b.relevance - a.relevance || a.item.id - b.item.id)
    .map(({ item }) => item);

  // 1. Weak verbs.
  const used = new Set<number>();
  for (const item of bullets) {
    if (result.length >= 2) break;
    for (const rule of rules) {
      const match = rule.pattern.exec(item.text.trim());
      if (!match) continue;
      let after = rule.rewrite(item.text.trim(), match);
      after = item.hasNumber ? `${after.replace(/[.;:]?\s*$/, "")}.` : RESULT_CLAUSE[cv.language](after);
      result.push({
        section: sectionLabel(item, locale),
        before: item.text.trim(),
        after,
        reason: fill(item.hasNumber ? t.weakReasonNumbers : t.weakReason, { weak: rule.weak }),
      });
      used.add(item.id);
      break;
    }
  }

  // 2. Bullets without numbers (two at most: the point is made after that).
  for (const item of bullets) {
    if (result.length >= 4) break;
    if (used.has(item.id) || item.hasNumber || item.text.length < 40) continue;
    result.push({
      section: sectionLabel(item, locale),
      before: item.text.trim(),
      after: RESULT_CLAUSE[cv.language](item.text.trim()),
      reason: t.numberReason,
    });
    used.add(item.id);
  }

  // 3. Summary aligned with the posting.
  const summary = cv.evidence.find((item) => item.section === "summary");
  const topSkills = context.matchedSkillIds.slice(0, 3).map((id) => skillName(id, cv.language));
  if (summary && topSkills.length >= 2) {
    const tt = T[cv.language];
    const years = context.years && context.years >= 1 ? fill(tt.summaryYears, { years: Math.floor(context.years) }) : "";
    result.push({
      section: t.summary,
      before: summary.text,
      after: fill(tt.summaryAfter, { years, skills: joinList(topSkills, cv.language) }).replace(/^\p{Ll}/u, (c) => c.toLocaleUpperCase(cv.language === "tr" ? "tr-TR" : "en-US")),
      reason: fill(t.summaryReason, { skills: joinList(topSkills, locale) }),
    });
  }

  // 4. Skills the CV implies but never names.
  if (context.impliedOnly.length > 0) {
    const names = context.impliedOnly.slice(0, 4).map((entry) => skillName(entry.id, cv.language));
    const via = [...new Set(context.impliedOnly.slice(0, 4).map((entry) => skillName(entry.via, locale)))];
    const skillsLine = cv.evidence
      .filter((item) => item.section === "skills")
      .sort((a, b) => b.skills.length - a.skills.length || a.id - b.id)[0];
    const before = skillsLine ? skillsLine.text : t.keywordsBefore;
    result.push({
      section: t.skills,
      before,
      after: skillsLine ? `${skillsLine.text.replace(/[.\s]+$/, "")}, ${names.join(", ")}` : names.join(", "),
      reason: fill(t.keywordsReason, { list: joinList(context.impliedOnly.slice(0, 4).map((e) => skillName(e.id, locale)), locale), via: joinList(via, locale) }),
    });
  }

  // 5. Checks: contact links, length, dates, skills section.
  const checks: Improvement[] = [];
  const present: string[] = [];
  const missing: string[] = [];
  (cv.contact.email ? present : missing).push(t.email);
  (cv.contact.phone ? present : missing).push(t.phone);
  (cv.contact.linkedin ? present : missing).push(t.linkedin);
  (cv.contact.github || cv.contact.website ? present : missing).push(t.github);
  if (missing.length > 0) {
    checks.push({
      section: t.general,
      before: present.length ? fill(t.contactBefore, { present: fill(t.contactPresent, { list: joinList(present, locale) }), missing: joinList(missing, locale) }) : t.contactNone,
      after: fill(t.contactAfter, { list: joinList(missing, locale) }),
      reason: t.contactReason,
    });
  }
  if (cv.wordCount < 250) {
    checks.push({ section: t.general, before: fill(t.shortBefore, { words: cv.wordCount }), after: t.shortAfter, reason: t.shortReason });
  } else if (cv.wordCount > 1100) {
    checks.push({ section: t.general, before: fill(t.longBefore, { words: cv.wordCount }), after: t.longAfter, reason: t.longReason });
  }
  if (cv.experience.entries.length === 0) {
    checks.push({ section: t.general, before: t.datesBefore, after: t.datesAfter, reason: t.datesReason });
  }
  if (!cv.sections.has("skills")) {
    checks.push({ section: t.general, before: t.skillsBefore, after: t.skillsAfter, reason: t.skillsReason });
  }
  result.push(...checks.slice(0, 2));

  return result.slice(0, 8).map((item) => ({ ...item, before: clip(item.before, 400), after: clip(item.after, 500) }));
}
