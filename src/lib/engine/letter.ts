// Cover letter template engine. No language model: the letter is assembled from sentence
// variants, filled with facts the analysis extracted (role, company, strongest matched skills,
// real CV sentences with results, the main gap). Variants are picked with a seeded generator,
// so the same input always gives the same letter and "another variant" gives a different one.

import { mentionName, SKILL_BY_ID } from "./skills";
import { joinList, lowerFirst, seeded, upperFirst } from "./text";
import { canInflect, suffix } from "./turkish";

export type Tone = "formal" | "friendly";
export type LetterLength = "short" | "medium" | "long";
export type Lang = "tr" | "en";

export interface LetterOptions {
  tone: Tone;
  length: LetterLength;
  language: Lang;
}

/** Facts for the letter, produced by the analysis (serialisable, so it can cross the worker). */
export interface LetterContext {
  cvLanguage: Lang;
  jobLanguage: Lang;
  name: string | null;
  role: string | null;
  company: string | null;
  years: number | null;
  /** Strongest matched required skills, most important first. */
  topSkills: string[];
  /** Matched soft/method skills worth a sentence (mentoring, code review…). */
  softSkills: string[];
  /** The most important missing skill and CV skills that make up for it. */
  gap: { id: string; adjacent: string[] } | null;
  /** Real CV sentences (in the CV language) with results or many matched skills. */
  achievements: Array<{ text: string; company: string | null }>;
  /** Skills from the most recent job, for letters written in a different language than the CV. */
  recentCompany: string | null;
  recentSkills: string[];
  /** A sentence from the posting's company description (in the posting language). */
  hook: string | null;
  seed: string;
}

type Pick = <T>(items: readonly T[]) => T;

function chooser(seed: string): Pick {
  const random = seeded(seed);
  return <T,>(items: readonly T[]) => items[Math.floor(random() * items.length)]!;
}

function mention(id: string, language: Lang): string {
  return SKILL_BY_ID.has(id) ? mentionName(id, language) : id;
}

function list(ids: readonly string[], language: Lang): string {
  return joinList(ids.map((id) => mention(id, language)), language);
}

// "…ürünü geliştirdim." → a clause that can follow "Örneğin Nova Dijital'de".
function asTurkishClause(sentence: string): string | null {
  const clean = sentence.trim().replace(/[.;:!]+$/, "");
  // First-person past tense ("geliştirdim", "kurdum", "sağladım") reads naturally inside the letter.
  if (!/(d[ıiuü]m|t[ıiuü]m|m[ıiuü]ş[ıiuü]m|yorum)$/u.test(clean)) return null;
  const firstWord = clean.split(/\s+/)[0] ?? "";
  const keepCase = /[A-Z].*[A-Z]|[.#+\d]/.test(firstWord) || isSkillWord(firstWord);
  return keepCase ? clean : lowerFirst(clean, "tr");
}

// Irregular past-tense verbs that often open a CV bullet; regular ones end in "-ed".
const IRREGULAR_PAST = new Set(
  "built rebuilt wrote rewrote led ran made grew drove won kept found sent spent taught set cut put began brought chose did drew gave got held knew left lost met paid read sold spoke stood took told thought understood went oversaw undertook overcame shipped".split(" "),
);

function asEnglishClause(sentence: string): string | null {
  const clean = sentence.trim().replace(/[.;:!]+$/, "");
  if (/^I\s/.test(clean)) return clean;
  const firstWord = (clean.split(/\s+/)[0] ?? "").toLowerCase();
  // CV bullets usually start with a past-tense verb: "Built…", "Led…", "Designed…".
  if (!/^[a-z]+ed$/.test(firstWord) && !IRREGULAR_PAST.has(firstWord)) return null;
  return `I ${lowerFirst(clean, "en")}`;
}

function isSkillWord(word: string): boolean {
  const lower = word.toLowerCase();
  for (const entry of SKILL_BY_ID.values()) if (entry.name.toLowerCase().split(/\s/)[0] === lower) return true;
  return false;
}

function companyAt(company: string, language: Lang): string {
  if (language === "en") return `At ${company}, `;
  return canInflect(company) ? `${suffix(company, "locative")} ` : `${company} bünyesinde `;
}

/** "4 yılı aşkın" / "more than 4 years" when clearly past a whole year, otherwise "yaklaşık 5 yıllık" / "about 5 years". */
function yearsPhrase(years: number | null, language: Lang): { lead: string; over: boolean; value: number } | null {
  if (years === null || years < 1) return null;
  const whole = Math.floor(years);
  const over = years - whole >= 0.25;
  const value = over ? whole : Math.round(years);
  return { lead: language === "tr" ? (over ? `${value} yılı aşkın` : `yaklaşık ${value} yıllık`) : over ? `more than ${value}` : `about ${value}`, over, value };
}

function possessive(name: string): string {
  return /s$/i.test(name) ? `${name}'` : `${name}'s`;
}

function article(word: string): string {
  return /^[aeiou]/i.test(word) ? "an" : "a";
}

// ----------------------------------------------------------------------------- sentence banks

function greeting(context: LetterContext, options: LetterOptions): string {
  const { company } = context;
  if (options.language === "tr") {
    return options.tone === "formal" ? "Sayın İşe Alım Ekibi," : company ? `Merhaba ${company} ekibi,` : "Merhaba,";
  }
  return options.tone === "formal" ? "Dear Hiring Team," : company ? `Hi ${company} team,` : "Hi there,";
}

function opening(context: LetterContext, options: LetterOptions, pick: Pick): string {
  const { role, company, topSkills } = context;
  const skills = topSkills.slice(0, 3);
  const tr = options.language === "tr";
  const roleNoun = role ? (tr ? `${role} pozisyonuna` : `the ${role} position`) : tr ? "ilandaki pozisyona" : "the advertised position";

  const first = tr
    ? options.tone === "formal"
      ? pick([
          company ? `${company} bünyesindeki ${roleNoun} başvurmak istiyorum.` : `${upperFirst(roleNoun, "tr")} başvurmak istiyorum.`,
          `${role ? `${role} ilanınızı` : "İlanınızı"} büyük bir ilgiyle okudum ve bu pozisyon için başvurumu iletmek istiyorum.`,
          company ? `${company} ekibinde ${role ? `${role} olarak` : "bu pozisyonda"} çalışma fırsatı için başvuruyorum.` : `${upperFirst(roleNoun, "tr")} başvuruyorum.`,
        ])
      : pick([
          company ? `${company} ekibinin ${role ? `${role} ilanını` : "ilanını"} görünce gerçekten heyecanlandım.` : `${role ? `${role} ilanınızı` : "İlanınızı"} görünce gerçekten heyecanlandım.`,
          `${role ? `${role} rolü` : "Bu rol"}, yapmayı en çok sevdiğim işlerle birebir örtüşüyor; bu yüzden size yazıyorum.`,
          company ? `${company} ekibine katılma fikri beni çok heyecanlandırıyor.` : "Bu pozisyon tam olarak aradığım türden bir rol.",
        ])
    : options.tone === "formal"
      ? pick([
          company ? `I am writing to apply for ${roleNoun} at ${company}.` : `I am writing to apply for ${roleNoun}.`,
          `I read your posting for ${role ? `the ${role} role` : "this role"} with great interest and would like to submit my application.`,
          company ? `I would like to be considered for ${roleNoun} at ${company}.` : `I would like to be considered for ${roleNoun}.`,
        ])
      : pick([
          company ? `I was genuinely excited to see ${possessive(company)} opening for ${role ? `${article(role)} ${role}` : "this role"}.` : `I was genuinely excited to see your posting for ${role ? `${article(role)} ${role}` : "this role"}.`,
          `${role ? `The ${role} role` : "This role"} lines up with the work I enjoy most, so I wanted to reach out.`,
          company ? `The idea of joining the ${company} team really excites me.` : "This is exactly the kind of role I have been looking for.",
        ]);

  if (skills.length === 0) return first;
  const skillText = list(skills, options.language);
  const years = yearsPhrase(context.years, options.language);
  const second = tr
    ? years
      ? pick([
          `${upperFirst(years.lead, "tr")} deneyimime ek olarak ${skillText} alanlarındaki birikimimle ekibinize hızlı katkı sağlayabileceğime inanıyorum.`,
          years.over
            ? `${years.value} yılı aşkın süredir ${skillText} ile üretim ortamında çalışıyorum; bu deneyimin ekibinize doğrudan katkı sağlayacağına inanıyorum.`
            : `Yaklaşık ${years.value} yıldır ${skillText} ile üretim ortamında çalışıyorum; bu deneyimin ekibinize doğrudan katkı sağlayacağına inanıyorum.`,
        ])
      : `${upperFirst(skillText, "tr")} alanlarındaki birikimimle ekibinize katkı sağlayabileceğime inanıyorum.`
    : years
      ? pick([
          `With ${years.lead} years of experience and a solid background in ${skillText}, I am confident I can contribute quickly.`,
          `I have spent ${years.lead} years working with ${skillText} in production, and I believe that experience would help your team directly.`,
        ])
      : `With hands-on experience in ${skillText}, I am confident I can contribute to your team.`;
  return `${first} ${second}`;
}

function evidenceParagraph(context: LetterContext, options: LetterOptions, pick: Pick, count: number): string | null {
  const sameLanguage = context.cvLanguage === options.language;
  const tr = options.language === "tr";
  if (sameLanguage) {
    const clauses = context.achievements
      .map((item) => ({ item, clause: tr ? asTurkishClause(item.text) : asEnglishClause(item.text) }))
      .filter((entry): entry is { item: (typeof context.achievements)[number]; clause: string } => entry.clause !== null)
      .slice(0, count);
    if (clauses.length > 0) {
      const sentences = clauses.map(({ item, clause }, index) => {
        if (index === 0) {
          const lead = item.company ? companyAt(item.company, options.language) : tr ? pick(["Örneğin ", "Son rolümde "]) : pick(["For example, ", "In my most recent role, "]);
          const body = tr ? clause : lowerFirst(clause, "en").replace(/^i\s/, "I ");
          return `${upperFirst(`${lead}${body}`, options.language)}.`;
        }
        const join = tr ? pick(["Bunun yanında ", "Ayrıca "]) : pick(["I also ", "On top of that, I "]);
        const body = tr ? clause : clause.replace(/^I\s/, "");
        return `${join}${body}.`;
      });
      return sentences.join(" ");
    }
  }
  // Different language (or no usable sentence): describe the work with skills and the company.
  const skills = context.recentSkills.length ? context.recentSkills : context.topSkills;
  if (skills.length === 0) return null;
  const skillText = list(skills.slice(0, 4), options.language);
  if (tr) {
    return context.recentCompany
      ? `${companyAt(context.recentCompany, "tr")}${skillText} ile üretim ortamında çalışan çözümler geliştirdim.`
      : `Son rolümde ${skillText} ile üretim ortamında çalışan çözümler geliştirdim.`;
  }
  return context.recentCompany
    ? `At ${context.recentCompany}, I built production solutions with ${skillText}.`
    : `In my most recent role, I built production solutions with ${skillText}.`;
}

function alignmentParagraph(context: LetterContext, options: LetterOptions, pick: Pick): string | null {
  const skills = context.topSkills.slice(0, 3);
  if (skills.length === 0) return null;
  const tr = options.language === "tr";
  const skillText = list(skills, options.language);
  const first = tr
    ? pick([
        `İlanda öne çıkan ${skillText} gereksinimlerini üretim ortamındaki deneyimimle karşılıyorum.`,
        `${upperFirst(skillText, "tr")} konusundaki deneyimim, ilanda tarif ettiğiniz işlere doğrudan karşılık geliyor.`,
      ])
    : pick([
        `I meet the key requirements in your posting, ${skillText}, with hands-on production experience.`,
        `My experience with ${skillText} maps directly to the work described in your posting.`,
      ]);
  const soft = context.softSkills.slice(0, 2);
  if (soft.length === 0) return first;
  const softText = list(soft, options.language);
  const second = tr
    ? pick([
        `${upperFirst(softText, "tr")} konusundaki deneyimim de ekip içinde bilgi paylaşımına ve kaliteye katkı sunmamı sağlıyor.`,
        `Bunun yanında ${softText} konusundaki deneyimimi ekibinize taşımaktan memnuniyet duyarım.`,
      ])
    : pick([
        `My experience with ${softText} also helps me raise quality and share knowledge within a team.`,
        `I would also bring my experience with ${softText} to your team.`,
      ]);
  return `${first} ${second}`;
}

function gapParagraph(context: LetterContext, options: LetterOptions, pick: Pick): string | null {
  if (!context.gap) return null;
  const tr = options.language === "tr";
  const gap = mention(context.gap.id, options.language);
  const adjacent = context.gap.adjacent.length ? list(context.gap.adjacent.slice(0, 2), options.language) : null;
  if (tr) {
    if (options.tone === "formal") {
      return adjacent
        ? `${upperFirst(gap, "tr")} konusundaki deneyimimin henüz sınırlı olduğunu açıkça belirtmek isterim; ancak ${adjacent} ile edindiğim deneyim, bu alana hızla uyum sağlamam için sağlam bir temel sunuyor.`
        : `${upperFirst(gap, "tr")} konusundaki deneyimimin henüz sınırlı olduğunu açıkça belirtmek isterim; bu açığı kapatmak için somut bir öğrenme planım var ve yeni teknolojileri hızlı öğrenmeye alışkınım.`;
    }
    return adjacent
      ? `Açık konuşmam gerekirse ${gap} tarafında henüz derin bir tecrübem yok; yine de ${adjacent} pratiğim sayesinde bu açığı hızla kapatabileceğime inanıyorum.`
      : `Açık konuşmam gerekirse ${gap} tarafında henüz derin bir tecrübem yok; yine de yeni konuları hızlı öğrenmeye alışkınım ve bu açığı kısa sürede kapatabileceğime inanıyorum.`;
  }
  if (options.tone === "formal") {
    return adjacent
      ? `I want to be open that my experience with ${gap} is still limited; however, my work with ${adjacent} gives me a solid foundation to get up to speed quickly.`
      : `I want to be open that my experience with ${gap} is still limited; I have a concrete plan to close this gap and I am used to learning new technologies quickly.`;
  }
  return adjacent
    ? `To be upfront, I don't have deep ${gap} experience yet, but my hands-on practice with ${adjacent} makes me confident I can close that gap quickly.`
    : `To be upfront, I don't have deep ${gap} experience yet, but I learn new tools fast and I am confident I can close that gap quickly.`;
  void pick;
}

function motivationParagraph(context: LetterContext, options: LetterOptions, pick: Pick): string | null {
  const tr = options.language === "tr";
  const company = context.company;
  if (context.hook && context.jobLanguage === options.language && context.hook.length <= 180) {
    const hook = context.hook.replace(/[.!]+$/, "");
    return tr
      ? pick([
          `İlanınızdaki “${hook}” ifadesi, ölçek ve etki açısından tam da çalışmak istediğim türden bir ortamı anlatıyor.`,
          `“${hook}” cümlesi, bu rolde çözülecek problemlerin büyüklüğünü gösteriyor; beni en çok heyecanlandıran da bu.`,
        ])
      : pick([
          `The line “${hook}” in your posting describes exactly the kind of scale and impact I want to work on.`,
          `“${hook}” shows the size of the problems this role solves, and that is what excites me most.`,
        ]);
  }
  if (!company) return null;
  return tr
    ? `${company} ekibinin ürününe ve çalışma biçimine duyduğum ilgi, kariyerimde atmak istediğim adımla doğrudan örtüşüyor.`
    : `My interest in what the ${company} team is building lines up directly with the next step I want to take in my career.`;
}

function closing(options: LetterOptions, pick: Pick): string {
  if (options.language === "tr") {
    return options.tone === "formal"
      ? pick([
          "Ekibinize nasıl katkı sağlayabileceğimi bir görüşmede ayrıntılı olarak konuşmaktan memnuniyet duyarım. Zaman ayırdığınız için teşekkür ederim.",
          "Uygun gördüğünüz bir zamanda görüşme fırsatı bulmayı umuyorum. İlginiz ve zamanınız için teşekkür ederim.",
        ])
      : pick([
          "Sizinle tanışıp ekibinize nasıl katkı sağlayabileceğimi konuşmayı çok isterim.",
          "Bir görüşmede tanışmak ve sorularınızı yanıtlamak beni çok mutlu eder.",
        ]);
  }
  return options.tone === "formal"
    ? pick([
        "I would welcome the opportunity to discuss how I could contribute to your team. Thank you for your time and consideration.",
        "I would be glad to discuss my application in an interview at your convenience. Thank you for your time.",
      ])
    : pick(["I'd love to meet and talk about how I could help your team.", "I'd be really happy to meet and answer any questions you have."]);
}

function signOff(context: LetterContext, options: LetterOptions): string {
  const line = options.language === "tr" ? (options.tone === "formal" ? "Saygılarımla," : "İyi çalışmalar dilerim,") : options.tone === "formal" ? "Kind regards," : "Best,";
  return context.name ? `${line}\n${context.name}` : line;
}

// ----------------------------------------------------------------------------- assembly

type Block = "evidence" | "alignment" | "gap" | "motivation";

const STRUCTURES: Record<LetterLength, Block[][]> = {
  short: [["evidence", "alignment"], ["alignment", "evidence"], ["evidence", "gap"]],
  medium: [
    ["evidence", "alignment", "gap"],
    ["alignment", "evidence", "gap"],
    ["evidence", "gap", "alignment"],
  ],
  long: [
    ["evidence", "alignment", "gap", "motivation"],
    ["motivation", "evidence", "alignment", "gap"],
    ["alignment", "evidence", "motivation", "gap"],
  ],
};

/** Writes the letter. `variant` switches structure and sentence choices; 0 is the default. */
export function writeLetter(context: LetterContext, options: LetterOptions, variant = 0): string {
  const pick = chooser(`${context.seed}|${options.tone}|${options.length}|${options.language}|${variant}`);
  const structures = STRUCTURES[options.length];
  const structure = structures[variant % structures.length]!;
  const evidenceCount = options.length === "long" ? 2 : options.length === "medium" ? 2 : 1;

  const paragraphs: string[] = [greeting(context, options), opening(context, options, pick)];
  for (const block of structure) {
    const paragraph =
      block === "evidence"
        ? evidenceParagraph(context, options, pick, evidenceCount)
        : block === "alignment"
          ? alignmentParagraph(context, options, pick)
          : block === "gap"
            ? gapParagraph(context, options, pick)
            : motivationParagraph(context, options, pick);
    if (paragraph && !paragraphs.includes(paragraph)) paragraphs.push(paragraph);
  }
  paragraphs.push(closing(options, pick), signOff(context, options));
  return paragraphs
    .map((paragraph) =>
      paragraph
        .replace(/[ \t]{2,}/g, " ")
        // "…at Bulutfon Yazılım A.Ş.." → one full stop.
        .replace(/(?<!\.)\.\.(?!\.)/g, ".")
        .trim(),
    )
    .join("\n\n");
}
