import bank from "./data/questions.json";
import type { JobProfile } from "./job";
import type { Locale } from "./messages";
import { fill } from "./messages";
import type { UnitResult } from "./score";
import { SKILL_BY_ID, skillName, type SkillCategory } from "./skills";
import { hash, joinList } from "./text";

export type BankType = "technical" | "behavioral" | "situational" | "motivation" | "gap";

export interface BankQuestion {
  id: string;
  type: BankType;
  skills?: string[];
  cats?: string[];
  topics?: string[];
  tr: { q: string; o: string[] };
  en: { q: string; o: string[] };
}

export const QUESTION_BANK: readonly BankQuestion[] = (bank as { questions: BankQuestion[] }).questions;

export interface PlannedQuestion {
  category: "technical" | "behavioral" | "situational" | "motivation";
  question: string;
  whyAsked: string;
  answerOutline: string[];
  /** Text used to find CV evidence for the question. */
  evidenceQuery: string;
  /** Skill ids that make good evidence (the focus skill or what makes up for a gap). */
  evidenceSkills: string[];
  bankId: string;
}

const WHY = {
  tr: {
    required: "İlan {skill} becerisini zorunlu tutuyor; bilginizin derinliğini ve gerçek proje deneyiminizi ölçmek isteyecekler.",
    responsibility: "Rolün sorumluluklarından biri {skill} gerektiriyor; bunu işte nasıl uyguladığınızı görmek isteyecekler.",
    preferred: "{skill} ilanda tercih sebebi; bu konudaki deneyiminiz sizi diğer adaylardan ayırabilir.",
    general: "CV'nizdeki deneyimin derinliğini ve sizin bireysel katkınızı anlamak isteyecekler.",
    gap: "{skill} ilanda {importance} ama CV'nizde görünmüyor; öğrenme yaklaşımınızı ve aktarılabilir deneyiminizi görmek isteyecekler.",
    importanceRequired: "zorunlu",
    importancePreferred: "tercih sebebi",
    topics: {
      mentoring: "Rol ekip içi rehberlik ve bilgi paylaşımı içeriyor; bunu nasıl yaptığınızı görmek isteyecekler.",
      leadership: "Liderlik ve etki alanınızı ölçmek isteyecekler.",
      teamwork: "Farklı ekip ve paydaşlarla uyum içinde çalışabildiğinizi görmek isteyecekler.",
      conflict: "Anlaşmazlıkları yapıcı biçimde çözüp çözemediğinizi anlamak isteyecekler.",
      failure: "Hatalardan nasıl öğrendiğinizi ve sorumluluk alıp almadığınızı görmek isteyecekler.",
      learning: "Yeni konuları ne kadar hızlı öğrendiğinizi görmek isteyecekler.",
      pressure: "Baskı altında önceliklendirme ve iletişim becerinizi görmek isteyecekler.",
      deadline: "Sıkışık takvimde kapsam ve kalite dengesini nasıl kurduğunuzu görmek isteyecekler.",
      customer: "Müşteri odaklılığınızı ve geri bildirimi işe nasıl yansıttığınızı görmek isteyecekler.",
      ownership: "Sorumluluk alıp almadığınızı ve inisiyatif gösterip göstermediğinizi anlamak isteyecekler.",
      incident: "Canlı sistemlerde olay yönetimi ve önceliklendirme yaklaşımınız sınanıyor.",
      planning: "Planlama ve önceliklendirme yaklaşımınızı görmek isteyecekler.",
      quality: "Kalite konusundaki duruşunuzu ve risk yönetiminizi görmek isteyecekler.",
      stakeholder: "Farklı beklentileri yönetme becerinizi görmek isteyecekler.",
      decision: "Belirsizlik altında nasıl karar verdiğinizi görmek isteyecekler.",
      company: "Motivasyonunuzun ve şirkete ilginizin gerçek olup olmadığını anlamak isteyecekler.",
      growth: "Uzun vadeli hedeflerinizi ve ekipte kalıcılığınızı anlamak isteyecekler.",
      domain: "Alan deneyiminiz sınırlı; uyum sağlama planınızı ve ilginizi görmek isteyecekler.",
      general: "Sizi diğer adaylardan ayıran yanları görmek isteyecekler.",
    } as Record<string, string>,
    yourCompany: "bu şirket",
    similarWork: "benzer projeler",
  },
  en: {
    required: "The posting requires {skill}; they will want to gauge the depth of your knowledge and real project experience.",
    responsibility: "One of the role's responsibilities needs {skill}; they will want to see how you apply it at work.",
    preferred: "{skill} is a nice-to-have; experience with it can set you apart from other candidates.",
    general: "They will want to understand the depth of the experience in your CV and your individual contribution.",
    gap: "{skill} is {importance} in the posting but not visible in your CV; they will want to see how you learn and what experience transfers.",
    importanceRequired: "required",
    importancePreferred: "a nice-to-have",
    topics: {
      mentoring: "The role includes mentoring and knowledge sharing; they will want to see how you do it.",
      leadership: "They will want to gauge your leadership and scope of influence.",
      teamwork: "They will want to see that you work well with other teams and stakeholders.",
      conflict: "They will want to know whether you resolve disagreements constructively.",
      failure: "They will want to see how you learn from mistakes and whether you take ownership.",
      learning: "They will want to see how quickly you learn new things.",
      pressure: "They will want to see how you prioritise and communicate under pressure.",
      deadline: "They will want to see how you balance scope and quality on a tight schedule.",
      customer: "They will want to see your customer focus and how you act on feedback.",
      ownership: "They will want to know whether you take ownership and show initiative.",
      incident: "Your approach to incidents and prioritisation in live systems is being tested.",
      planning: "They will want to see how you plan and prioritise.",
      quality: "They will want to see where you stand on quality and how you manage risk.",
      stakeholder: "They will want to see how you manage different expectations.",
      decision: "They will want to see how you decide under uncertainty.",
      company: "They will want to know whether your motivation and interest in the company are real.",
      growth: "They will want to understand your long-term goals and whether you will stay.",
      domain: "Your domain experience is limited; they will want to see your plan to get up to speed and your interest.",
      general: "They will want to see what sets you apart from other candidates.",
    } as Record<string, string>,
    yourCompany: "this company",
    similarWork: "similar projects",
  },
} as const;

const CORE: ReadonlySet<SkillCategory> = new Set(["language", "frontend", "backend", "mobile", "database", "cloud", "devops", "data", "testing", "security", "business", "design"]);

function topicFor(job: JobProfile): { behavioral: string[]; situational: string } {
  const ids = new Set(job.units.flatMap((unit) => unit.ids));
  const behavioral: string[] = [];
  if (ids.has("mentoring") || ids.has("tech-leadership") || ids.has("leadership")) behavioral.push("mentoring");
  if (ids.has("stakeholder-management") || ids.has("requirements-analysis") || ids.has("teamwork")) behavioral.push("conflict");
  if (ids.has("customer-focus") || ids.has("customer-service")) behavioral.push("customer");
  behavioral.push("teamwork", "failure", "learning", "ownership");
  const technicalOps = ["observability", "sre", "system-design", "devops", "kubernetes", "load-balancing"].some((id) => ids.has(id));
  const planning = ["project-management", "product-management", "budgeting"].some((id) => ids.has(id));
  return { behavioral, situational: technicalOps ? "incident" : planning ? "planning" : "deadline" };
}

function pick<T>(items: readonly T[], seed: string): T | undefined {
  if (items.length === 0) return undefined;
  return items[hash(seed) % items.length];
}

/**
 * Picks ten questions for this CV and posting: technical ones on the most important skills the
 * CV covers, "how would you close this gap" questions for missing ones, then behavioral,
 * situational and motivation questions keyed to signals in the posting. Deterministic.
 */
export function planInterview(context: {
  job: JobProfile;
  results: UnitResult[];
  locale: Locale;
  seed: string;
  adjacentFor: (id: string) => string[];
}): PlannedQuestion[] {
  const { job, results, locale, seed } = context;
  const t = WHY[locale];
  const used = new Set<string>();
  const planned: PlannedQuestion[] = [];
  const company = job.company ?? t.yourCompany;

  const fromBank = (question: BankQuestion, vars: Record<string, string>, category: PlannedQuestion["category"], why: string, evidenceSkills: string[]) => {
    used.add(question.id);
    const text = fill(question[locale].q, vars);
    planned.push({
      category,
      question: text,
      whyAsked: why,
      answerOutline: question[locale].o.map((line) => fill(line, vars)),
      evidenceQuery: `${text} ${evidenceSkills.map((id) => skillName(id, locale)).join(" ")}`,
      evidenceSkills,
      bankId: question.id,
    });
  };

  // 1. Technical questions on matched skills, most important first.
  const matched = results
    .filter((result) => result.status !== "missing")
    .sort((a, b) => importanceRank(b) - importanceRank(a) || a.unit.order - b.unit.order);
  for (const result of matched) {
    if (planned.length >= 4) break;
    const id = result.matchedId!;
    const candidates = QUESTION_BANK.filter((question) => question.type === "technical" && !used.has(question.id) && question.skills?.includes(id));
    const question = pick(candidates, `${seed}:${id}`);
    if (!question) continue;
    const key = result.unit.importance === "preferred" ? t.preferred : result.unit.importance === "responsibility" ? t.responsibility : t.required;
    fromBank(question, { company }, "technical", fill(key, { skill: skillName(id, locale) }), [id]);
  }

  // 2. Gap questions for the most important missing skills.
  const missing = results
    .filter((result) => result.status === "missing" && result.unit.importance !== "preferred")
    .filter((result) => CORE.has(SKILL_BY_ID.get(result.unit.ids[0]!)!.cat))
    .sort((a, b) => importanceRank(b) - importanceRank(a) || a.unit.order - b.unit.order)
    .slice(0, 2);
  const gapTemplates = QUESTION_BANK.filter((question) => question.type === "gap");
  missing.forEach((result, index) => {
    const id = result.unit.ids[0]!;
    const name = result.unit.ids.map((item) => skillName(item, locale)).join(" / ");
    const adjacent = context.adjacentFor(id);
    const why = fill(t.gap, { skill: name, importance: result.unit.importance === "required" ? t.importanceRequired : t.importancePreferred });
    const specific = index === 0 ? QUESTION_BANK.find((question) => question.type === "technical" && !used.has(question.id) && question.skills?.[0] === id) : undefined;
    if (specific) {
      fromBank(specific, { company }, "technical", why, adjacent);
      return;
    }
    const template = gapTemplates[(hash(`${seed}:${id}`) + index) % gapTemplates.length]!;
    fromBank(
      template,
      { skill: name, adjacent: adjacent.length ? joinList(adjacent.map((item) => skillName(item, locale)), locale) : t.similarWork, company },
      "technical",
      why,
      adjacent,
    );
  });

  // 3. Behavioral, situational and motivation questions keyed to the posting.
  const { behavioral, situational } = topicFor(job);
  const byTopic = (type: BankType, topic: string) =>
    QUESTION_BANK.filter((question) => question.type === type && !used.has(question.id) && question.topics?.includes(topic));

  let behavioralCount = 0;
  for (const topic of behavioral) {
    if (behavioralCount >= 2) break;
    const question = pick(byTopic("behavioral", topic), `${seed}:${topic}`);
    if (!question) continue;
    fromBank(question, { company }, "behavioral", t.topics[topic] ?? t.topics.general!, []);
    behavioralCount += 1;
  }

  const situationalQuestion = pick(byTopic("situational", situational), `${seed}:${situational}`);
  if (situationalQuestion) fromBank(situationalQuestion, { company }, "situational", t.topics[situational] ?? t.topics.general!, situationalQuestion.skills ?? []);

  const motivationTopic = job.company ? "company" : "growth";
  const motivation = QUESTION_BANK.find((question) => question.type === "motivation" && question.topics?.includes(motivationTopic) && !used.has(question.id));
  if (motivation) fromBank(motivation, { company }, "motivation", t.topics[motivationTopic]!, []);

  const domainGap = results.some((result) => result.status === "missing" && SKILL_BY_ID.get(result.unit.ids[0]!)?.cat === "business" && result.unit.importance !== "required");
  if (domainGap) {
    const domain = QUESTION_BANK.find((question) => question.id === "mot-domain-1");
    if (domain && !used.has(domain.id)) fromBank(domain, { company }, "motivation", t.topics.domain!, []);
  }

  // 4. Fill up to ten: more technical questions on matched skills, then category questions.
  for (const result of matched) {
    if (planned.length >= 10) break;
    const id = result.matchedId!;
    const question = QUESTION_BANK.find((item) => item.type === "technical" && !used.has(item.id) && item.skills?.includes(id));
    if (question) fromBank(question, { company }, "technical", fill(t.required, { skill: skillName(id, locale) }), [id]);
  }
  const categories = new Set(job.units.map((unit) => SKILL_BY_ID.get(unit.ids[0]!)?.cat));
  for (const question of QUESTION_BANK) {
    if (planned.length >= 10) break;
    if (question.type !== "technical" || used.has(question.id) || !question.cats) continue;
    if (question.cats.includes("*") || question.cats.some((cat) => categories.has(cat as SkillCategory))) fromBank(question, { company }, "technical", t.general, []);
  }
  for (const question of QUESTION_BANK) {
    if (planned.length >= 10) break;
    if ((question.type === "behavioral" || question.type === "motivation") && !used.has(question.id)) {
      fromBank(question, { company }, question.type, t.topics[question.topics?.[0] ?? "general"] ?? t.topics.general!, []);
    }
  }

  const order: Record<PlannedQuestion["category"], number> = { technical: 0, behavioral: 1, situational: 2, motivation: 3 };
  return planned.slice(0, 10).sort((a, b) => order[a.category] - order[b.category]);
}

function importanceRank(result: UnitResult): number {
  return result.unit.importance === "required" ? 3 : result.unit.importance === "responsibility" ? 2 : 1;
}
