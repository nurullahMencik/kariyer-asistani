import { describe, expect, it } from "vitest";
import { canInflect, suffix } from "./turkish";

describe("Turkish suffixes follow vowel harmony and how the name is read", () => {
  it.each([
    ["React", "locative", "React'te"],
    ["Docker", "locative", "Docker'da"],
    ["Python", "locative", "Python'da"],
    ["Azure", "locative", "Azure'da"],
    ["Linux", "locative", "Linux'ta"],
    ["Kubernetes", "locative", "Kubernetes'te"],
    ["SQL", "locative", "SQL'de"],
    ["AWS", "dative", "AWS'ye"],
    ["İstanbul", "locative", "İstanbul'da"],
    ["İstanbul", "genitive", "İstanbul'un"],
    ["Rotaport", "genitive", "Rotaport'un"],
    ["Rotaport", "locative", "Rotaport'ta"],
    ["Pixelhane Ajans", "locative", "Pixelhane Ajans'ta"],
    ["Nova Dijital Çözümler", "locativeKi", "Nova Dijital Çözümler'deki"],
    ["Getir", "accusative", "Getir'i"],
    ["Trendyol", "ablative", "Trendyol'dan"],
    ["2024", "locative", "2024'te"],
    ["2020", "locative", "2020'de"],
    ["1990", "locative", "1990'da"],
  ] as const)("%s + %s → %s", (word, kind, expected) => {
    expect(suffix(word, kind)).toBe(expected);
  });

  it("refuses to inflect URLs", () => {
    expect(canInflect("Rotaport Lojistik")).toBe(true);
    expect(canInflect("example.com/jobs")).toBe(false);
  });
});
