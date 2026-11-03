import { describe, expect, it } from "vitest";
import { clip, contentTokens, detectLanguage, fold, joinList, matchForm, seeded, splitSentences, stem, stripApostropheSuffixes, titleCase } from "./text";

describe("Turkish-aware normalization", () => {
  it("folds dotted and dotless i, diacritics and case", () => {
    expect(fold("İŞ Deneyimi")).toBe("is deneyimi");
    expect(fold("ışık IŞIK Işık")).toBe("isik isik isik");
    expect(fold("Yapay Zekâ")).toBe("yapay zeka");
    expect(fold("ÇĞÖŞÜ çğöşü")).toBe("cgosu cgosu");
    expect(fold("LINUX")).toBe("linux");
  });

  it("strips case suffixes written after an apostrophe", () => {
    expect(stripApostropheSuffixes("React'te, Docker'ı ve SQL'e")).toBe("React, Docker ve SQL");
    expect(stripApostropheSuffixes("Node.js'te ve C#'ta")).toBe("Node.js ve C#");
    expect(stripApostropheSuffixes("2024'te başladım")).toBe("2024 başladım");
    expect(stripApostropheSuffixes("Kubernetes’in node’ları")).toBe("Kubernetes node");
    expect(matchForm("AWS'ye ve İstanbul'da")).toBe("aws ve istanbul");
  });

  it("applies a light stemmer to Turkish and English tokens", () => {
    expect(stem("veritabanlarinda")).toBe("veritaban");
    expect(stem("testleri")).toBe("test");
    expect(stem("developers")).toBe("developer");
    expect(stem("c#")).toBe("c#");
    expect(contentTokens("React'te birim testleri yazdım ve the tests")).toEqual(["react", "birim", "test", "yazdim", "test"]);
  });

  it("splits sentences without breaking Node.js, ASP.NET, 3.5 or abbreviations", () => {
    expect(splitSentences("ASP.NET Core ve Node.js kullandım. Performansı %3.5 artırdım. Ayrıca vb. işler yaptım.")).toEqual([
      "ASP.NET Core ve Node.js kullandım.",
      "Performansı %3.5 artırdım.",
      "Ayrıca vb. işler yaptım.",
    ]);
    expect(splitSentences("Built X; shipped Y. Then Z")).toEqual(["Built X; shipped Y.", "Then Z"]);
  });

  it("detects the language of a document", () => {
    expect(detectLanguage("Deneyim: React ile geliştirdim ve İstanbul'da çalıştım.")).toBe("tr");
    expect(detectLanguage("Experience: I developed the frontend with React and the API for the team.")).toBe("en");
  });

  it("formats names and lists", () => {
    expect(titleCase("ELİF KAYA", "tr")).toBe("Elif Kaya");
    expect(titleCase("IŞIL İNCE", "tr")).toBe("Işıl İnce");
    expect(joinList(["A", "B", "C"], "tr")).toBe("A, B ve C");
    expect(joinList(["A", "B"], "en")).toBe("A and B");
    expect(clip("bir iki üç dört beş altı", 12)).toBe("bir iki üç…");
  });

  it("gives deterministic pseudo-random sequences", () => {
    const a = seeded("seed");
    const b = seeded("seed");
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(seeded("other")()).not.toBe(seeded("seed")());
  });
});
