import { describe, expect, it } from "vitest";
import { buildCvProfile } from "./cv";
import { educationLevel, educationRequirement } from "./education";
import { claimedYears, findDateRanges, isInternship, requiredYears, totalMonths } from "./experience";
import { levelIn } from "./spoken";

const NOW = { year: 2026, month: 11 };

describe("date ranges", () => {
  it.each([
    ["Software Developer — Nova (Mart 2024 – Günümüz)", { start: { year: 2024, month: 3 }, end: NOW, ongoing: true }],
    ["Stajyer (Haziran – Eylül 2021)", { start: { year: 2021, month: 6 }, end: { year: 2021, month: 9 }, ongoing: false }],
    ["Analyst, Contoso (January 2020 to Present)", { start: { year: 2020, month: 1 }, end: NOW, ongoing: true }],
    ["Developer 03/2019 - 06/2021", { start: { year: 2019, month: 3 }, end: { year: 2021, month: 6 }, ongoing: false }],
    ["Engineer 2017-2019", { start: { year: 2017, month: 1 }, end: { year: 2019, month: 12 }, ongoing: false }],
    ["Uzman (Eyl 2022 - Şub 2024)", { start: { year: 2022, month: 9 }, end: { year: 2024, month: 2 }, ongoing: false }],
  ])("parses %s", (line, expected) => {
    expect(findDateRanges(line, NOW)[0]).toMatchObject(expected);
  });

  it("ignores phone numbers, version numbers and impossible ranges", () => {
    expect(findDateRanges("+90 555 010 20 30 · .NET 8 · Angular 15-16", NOW)).toEqual([]);
    expect(findDateRanges("2025 - 2019", NOW)).toEqual([]);
  });

  it("counts overlapping months once, both ends inclusive", () => {
    const ranges = [...findDateRanges("Mart 2024 – Günümüz", NOW), ...findDateRanges("Ocak 2024 – Haziran 2024", NOW)];
    // Jan 2024 … Nov 2026 = 35 months
    expect(totalMonths(ranges)).toBe(35);
  });

  it("recognises internships", () => {
    expect(isInternship("Stajyer Yazılım Geliştirici — Atlas")).toBe(true);
    expect(isInternship("Software Development Intern")).toBe(true);
    expect(isInternship("Software Developer")).toBe(false);
  });
});

describe("total experience from a CV", () => {
  it("adds up work periods and keeps internships apart", () => {
    const cv = buildCvProfile(
      [
        "Ayşe Demir",
        "DENEYİM",
        "Backend Developer — Alfa Yazılım (Ocak 2021 – Aralık 2022)",
        "• Node.js ile API geliştirdim.",
        "Senior Backend Developer — Beta Teknoloji (Ocak 2023 – Günümüz)",
        "• Go ile servis yazdım.",
        "Stajyer — Gama Bilişim (Temmuz – Eylül 2020)",
        "EĞİTİM",
        "Hacettepe Üniversitesi — Bilgisayar Mühendisliği (2016 – 2020)",
      ].join("\n"),
      NOW,
    );
    expect(cv.experience.months).toBe(24 + 47);
    expect(cv.experience.internshipMonths).toBe(3);
    expect(cv.experience.entries.map((entry) => entry.company)).toEqual(["Alfa Yazılım", "Beta Teknoloji", "Gama Bilişim"]);
    // The education dates do not count as work.
    expect(cv.education.level).toBe(3);
  });
});

describe("required years in a posting", () => {
  it.each([
    ["En az 5 yıl deneyim", 5],
    ["minimum 3 yıl yazılım geliştirme tecrübesi", 3],
    ["3+ years of experience with React", 3],
    ["5 yıl ve üzeri deneyim", 5],
    ["At least five years in backend development", 5],
    ["3-5 yıl deneyimli", 3],
    ["4 yıldan fazla deneyim", 4],
    ["2 years experience; 6+ years preferred", 6],
  ])("%s → %i", (text, years) => {
    expect(requiredYears(text)).toBe(years);
  });

  it("returns null when no requirement is stated", () => {
    expect(requiredYears("Takım oyuncusu, öğrenmeye açık")).toBeNull();
  });

  it("reads a claimed total from a CV summary", () => {
    expect(claimedYears("4 yıllık deneyime sahip full-stack geliştiriciyim.")).toBe(4);
    expect(claimedYears("Data analyst with 3 years of experience")).toBe(3);
  });
});

describe("education and language levels", () => {
  it.each([
    ["Bilgisayar Mühendisliği Lisans", 3],
    ["Yüksek Lisans, Yazılım Mühendisliği", 4],
    ["Meslek Yüksekokulu, Bilgisayar Programcılığı (Ön Lisans)", 2],
    ["PhD in Computer Science", 5],
    ["Anadolu Lisesi mezunu", 1],
    ["BSc in Mathematics", 3],
  ])("%s → %i", (text, level) => {
    expect(educationLevel(text)).toBe(level);
  });

  it("reads the education requirement and whether related fields count", () => {
    expect(educationRequirement(["Bilgisayar Mühendisliği veya ilgili bölümlerden lisans derecesi"])).toMatchObject({
      level: 3,
      fields: expect.arrayContaining(["computing", "engineering"]),
      relatedAccepted: true,
    });
  });

  it.each([
    ["İngilizce (B2 — teknik dokümantasyon)", "B2"],
    ["English: C1", "C1"],
    ["İleri düzey İngilizce", "C1"],
    ["Türkçe (ana dil)", "C2"],
    ["Fluent English", "C1"],
    ["İyi derecede İngilizce", "B2"],
    ["Almanca (orta seviye)", "B1"],
    ["IELTS 7.5", "C1"],
    ["YDS: 72", "B2"],
  ])("%s → %s", (text, level) => {
    expect(levelIn(text)).toBe(level);
  });
});
