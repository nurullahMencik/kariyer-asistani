import { describe, expect, it } from "vitest";
import { PAIRS } from "./__fixtures__/pairs";
import { analyze } from "./analyze";
import { buildCvProfile } from "./cv";
import { suggestImprovements } from "./suggestions";

const NOW = { year: 2026, month: 11 };

function suggestions(cvText: string, locale: "tr" | "en", extra: Partial<Parameters<typeof suggestImprovements>[0]> = {}) {
  const cv = buildCvProfile(cvText, NOW);
  return suggestImprovements({ cv, locale, matchedSkillIds: [], impliedOnly: [], jobSkillIds: new Set(), role: null, years: null, ...extra });
}

const TR_CV = `Can Öz
can@example.com · +90 555 000 00 00
DENEYİM
Geliştirici — Delta Yazılım (Ocak 2022 – Günümüz)
• Ödeme sayfası için performans çalışmaları yaptım.
• Yeni gelen iki stajyere kod incelemelerinde destek oldum.
• Müşteri paneli için yeni raporlama ekranları geliştirdim.
BECERİLER
React, TypeScript, Node.js`;

const EN_CV = `Sam Lee
sam@example.com
EXPERIENCE
Developer — Omega Labs (January 2022 – Present)
• Worked on the checkout page performance.
• Helped build the new onboarding flow.
• Responsible for the internal admin tools.
SKILLS
React, TypeScript`;

describe("CV suggestions (rule-based)", () => {
  it("replaces weak Turkish verbs while keeping the sentence and its case endings", () => {
    const items = suggestions(TR_CV, "tr");
    const weak = items.filter((item) => item.reason.includes("pasif"));
    expect(weak.map((item) => item.after)).toEqual(
      expect.arrayContaining([
        "Ödeme sayfası için performans çalışmaları yürüttüm; bu sayede [ölçülebilir sonuç, ör. %X iyileşme] sağladım.",
        "Yeni gelen iki stajyere kod incelemelerinde rehberlik ettim; bu sayede [ölçülebilir sonuç, ör. %X iyileşme] sağladım.",
      ]),
    );
    // "before" is always a real line of the CV.
    for (const item of weak) expect(TR_CV).toContain(item.before);
  });

  it("replaces weak English openers with action verbs", () => {
    const after = suggestions(EN_CV, "en").map((item) => item.after);
    expect(after.some((text) => text.startsWith("Led the checkout page performance"))).toBe(true);
    expect(after.some((text) => text.startsWith("Contributed to building the new onboarding flow"))).toBe(true);
  });

  it("asks for a number where a bullet has none", () => {
    const items = suggestions(TR_CV, "tr");
    const quantify = items.find((item) => item.before.startsWith("Müşteri paneli için"));
    expect(quantify?.after).toContain("[ölçülebilir sonuç");
    expect(quantify?.reason).toContain("sayı yok");
  });

  it("suggests writing out skills the CV only implies", () => {
    const items = suggestions(TR_CV, "tr", { impliedOnly: [{ id: "javascript", via: "typescript" }] });
    const keywords = items.find((item) => item.section === "Beceriler")!;
    expect(keywords.before).toBe("React, TypeScript, Node.js");
    expect(keywords.after).toBe("React, TypeScript, Node.js, JavaScript");
  });

  it("checks contact links, length, dates and the skills section", () => {
    const bare = suggestions("Mehmet Kara\nÖzet: Satış uzmanıyım ve müşterilerle çalışmayı severim. Ekip çalışmasına yatkınım ve hızlı öğrenirim.", "tr");
    const general = bare.filter((item) => item.section === "Genel kontrol");
    expect(general.length).toBe(2);
    expect(general[0]!.after).toContain("LinkedIn");
    expect(general.map((item) => item.before).join(" ")).toMatch(/kelime|tarih aralığı/);
  });

  it("produces at most eight suggestions for a full CV, each with before, after and reason", async () => {
    const pair = PAIRS[0]!;
    const { analysis } = await analyze({ cvText: pair.cv, jobText: pair.job, locale: "tr" }, { now: NOW });
    expect(analysis.cvImprovements.length).toBeGreaterThanOrEqual(3);
    expect(analysis.cvImprovements.length).toBeLessThanOrEqual(8);
    for (const item of analysis.cvImprovements) {
      expect(item.before && item.after && item.reason && item.section).toBeTruthy();
      expect(item.after).not.toBe(item.before);
    }
  });
});
