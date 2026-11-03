import { describe, expect, it } from "vitest";
import { PAIRS } from "./__fixtures__/pairs";
import { analyze } from "./analyze";
import { writeLetter, type LetterContext, type LetterOptions } from "./letter";

const NOW = { year: 2026, month: 11 };
const TONES = ["formal", "friendly"] as const;
const LENGTHS = ["short", "medium", "long"] as const;
const LANGUAGES = ["tr", "en"] as const;

const contexts = await Promise.all(
  PAIRS.map(async (pair) => ({ pair, context: (await analyze({ cvText: pair.cv, jobText: pair.job, locale: pair.locale }, { now: NOW })).letter })),
);
const words = (text: string) => text.trim().split(/\s+/).length;

describe("cover letter template engine", () => {
  it("never leaves placeholders, empty slots or broken spacing (every pair × option × variant)", () => {
    for (const { pair, context } of contexts) {
      for (const tone of TONES) for (const length of LENGTHS) for (const language of LANGUAGES) for (const variant of [0, 1, 2, 3]) {
        const text = writeLetter(context, { tone, length, language }, variant);
        const where = `${pair.id} ${tone} ${length} ${language} ${variant}`;
        expect(text, where).not.toMatch(/\{|\}|undefined|null|NaN|\[object/);
        expect(text, where).not.toMatch(/ {2,}| ,| \.(\s|$)|\.\.(?!\.)|,,|\n{3,}/);
        expect(text, where).not.toMatch(/\b(\w+) \1\b/i);
        expect(words(text), where).toBeGreaterThan(40);
      }
    }
  });

  it("opens and closes in the chosen tone and language", () => {
    const { context } = contexts[0]!;
    const letter = (options: LetterOptions) => writeLetter(context, options);
    expect(letter({ tone: "formal", length: "medium", language: "tr" })).toMatch(/^Sayın İşe Alım Ekibi,[\s\S]+Saygılarımla,\nElif Kaya$/);
    expect(letter({ tone: "friendly", length: "medium", language: "tr" })).toMatch(/^Merhaba Rotaport Lojistik Teknolojileri ekibi,[\s\S]+İyi çalışmalar dilerim,\nElif Kaya$/);
    expect(letter({ tone: "formal", length: "medium", language: "en" })).toMatch(/^Dear Hiring Team,[\s\S]+Kind regards,\nElif Kaya$/);
    expect(letter({ tone: "friendly", length: "medium", language: "en" })).toMatch(/^Hi Rotaport Lojistik Teknolojileri team,[\s\S]+Best,\nElif Kaya$/);
  });

  it("uses the role, the company, the strongest skills and a real CV sentence with a result", () => {
    const { context } = contexts[0]!;
    const text = writeLetter(context, { tone: "formal", length: "medium", language: "tr" });
    expect(text).toContain("Kıdemli Full-Stack Geliştirici (React & .NET)");
    expect(text).toMatch(/Next\.js, TypeScript ve ASP\.NET Core/);
    // Real CV bullets, the first introduced with its company in the right Turkish case.
    expect(text).toContain("Nova Dijital Çözümler'de ASP.NET Core Web API ile sipariş ve stok servislerini yazdım;");
    expect(text).toContain("15'ten fazla kurumsal web sitesi ve kampanya sayfasını React ile geliştirdim.");
    // The main gap is named honestly, with skills that make up for it.
    expect(text).toMatch(/Microsoft Azure konusundaki deneyimimin henüz sınırlı olduğunu/);
  });

  it("gets longer from short to long", () => {
    for (const { context } of contexts) {
      for (const language of LANGUAGES) {
        const [short, medium, long] = LENGTHS.map((length) => words(writeLetter(context, { tone: "formal", length, language })));
        expect(short).toBeLessThan(long!);
        expect(medium).toBeLessThanOrEqual(long!);
      }
    }
  });

  it("varies structure and wording between variants but is stable for one variant", () => {
    const { context } = contexts[0]!;
    const options: LetterOptions = { tone: "formal", length: "long", language: "tr" };
    const variants = new Set([0, 1, 2].map((variant) => writeLetter(context, options, variant)));
    expect(variants.size).toBe(3);
    expect(writeLetter(context, options, 1)).toBe(writeLetter(context, options, 1));
  });

  it("does not quote CV sentences in a letter written in another language", () => {
    const { context } = contexts[0]!; // Turkish CV
    const english = writeLetter(context, { tone: "formal", length: "long", language: "en" });
    expect(english).not.toMatch(/geliştirdim|yazdım|kullandım/);
    expect(english).toContain("At Nova Dijital Çözümler, I built production solutions with");
  });

  it("still writes a sensible letter when the posting has no company or role", () => {
    const bare: LetterContext = {
      cvLanguage: "tr",
      jobLanguage: "tr",
      name: null,
      role: null,
      company: null,
      years: null,
      topSkills: [],
      softSkills: [],
      gap: null,
      achievements: [],
      recentCompany: null,
      recentSkills: [],
      hook: null,
      seed: "x",
    };
    for (const tone of TONES) for (const language of LANGUAGES) {
      const text = writeLetter(bare, { tone, length: "long", language });
      expect(text).not.toMatch(/\{|undefined|null| ,/);
      expect(text.split("\n\n").length).toBeGreaterThanOrEqual(3);
    }
  });
});
