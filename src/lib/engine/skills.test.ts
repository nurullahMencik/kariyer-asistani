import { describe, expect, it } from "vitest";
import { createMatcher, implied, mentionName, resolveOverlaps, SKILLS, SKILL_BY_ID, skillName } from "./skills";

const find = (text: string) => [...new Set(createMatcher(text)(text).map((hit) => hit.id))];

describe("skill dictionary", () => {
  it("has at least 400 skills with unique ids and valid references", () => {
    expect(SKILLS.length).toBeGreaterThanOrEqual(400);
    expect(new Set(SKILLS.map((skill) => skill.id)).size).toBe(SKILLS.length);
    for (const skill of SKILLS) {
      expect(skill.syn.length, skill.id).toBeGreaterThan(0);
      for (const ref of [...(skill.imp ?? []), ...(skill.rel ?? [])]) expect(SKILL_BY_ID.has(ref), `${skill.id} → ${ref}`).toBe(true);
    }
  });

  it("covers every kind of skill the assistant needs", () => {
    const categories = new Set(SKILLS.map((skill) => skill.cat));
    for (const cat of ["language", "frontend", "backend", "database", "cloud", "devops", "data", "testing", "tool", "method", "soft", "business", "spoken", "cert"]) {
      expect(categories.has(cat as never), cat).toBe(true);
    }
  });
});

describe("matching", () => {
  it("knows spelling variants and Turkish/English synonyms", () => {
    expect(find("Node, NodeJS ve Node.js")).toEqual(["nodejs"]);
    expect(find("Yapay zekâ projeleri")).toEqual(["ai"]);
    expect(find("AI-powered search")).toContain("ai");
    expect(find("MSSQL ve SQL Server")).toEqual(["sql-server"]);
    expect(find("C#, csharp")).toEqual(["csharp"]);
    expect(find("k8s cluster")).toEqual(["kubernetes"]);
    expect(find("birim testleri yazdım")).toEqual(["unit-testing"]);
    expect(find("mikroservis mimarisi")).toEqual(["microservices"]);
  });

  it("matches through Turkish case suffixes after an apostrophe", () => {
    expect(find("React'te ve Docker'da deneyim, SQL'e hâkimiyet")).toEqual(["react", "docker", "sql"]);
  });

  it("does not see skills inside other words or common words", () => {
    expect(find("JavaScript ile çalıştım")).toEqual(["javascript"]);
    expect(find("Kubernetes node'larını yönettim")).toEqual(["kubernetes"]);
    expect(find("English C1, Almanca B2")).toEqual(["english", "german"]);
    expect(find("We go to market fast with swift delivery")).toEqual([]);
    expect(find("R&D budget and an excellent team")).toEqual([]);
    expect(find("İletişim: ali@example.com")).toEqual([]);
    expect(find("the rest of the team")).toEqual([]);
  });

  it("recognises case-sensitive forms where the word is ambiguous", () => {
    expect(find("Go, Rust ve Swift")).toEqual(["go", "rust", "swift"]);
    expect(find("Built tools in Go and Python")).toEqual(["go", "python"]);
    expect(find("R ve Python ile analiz")).toEqual(["r", "python"]);
  });

  it("lets the longest match win, and keeps both readings of C/C++", () => {
    expect(find("React Native uygulaması")).toEqual(["react-native"]);
    expect(find("SQL Server Management Studio")).toEqual(["sql-server"]);
    expect(find("C/C++ geliştirme")).toEqual(["c", "cpp"]);
    expect(resolveOverlaps([{ id: "a", start: 0, end: 10 }, { id: "b", start: 2, end: 5 }, { id: "c", start: 8, end: 14 }]).map((hit) => hit.id)).toEqual(["a", "c"]);
  });

  it("derives implied skills (Next.js → React → JavaScript, ASP.NET Core → C#)", () => {
    const result = implied(["nextjs", "aspnet-core"]);
    expect(result.get("react")).toBe("nextjs");
    expect(result.get("javascript")).toBe("nextjs");
    expect(result.get("csharp")).toBe("aspnet-core");
    expect(result.has("nextjs")).toBe(false);
  });

  it("names skills in both languages and lower-cases concepts mid-sentence", () => {
    expect(skillName("query-optimization", "tr")).toBe("Sorgu optimizasyonu");
    expect(mentionName("query-optimization", "tr")).toBe("sorgu optimizasyonu");
    expect(mentionName("query-optimization", "en")).toBe("query optimization");
    expect(mentionName("azure", "tr")).toBe("Microsoft Azure");
    expect(mentionName("devops", "en")).toBe("DevOps");
    expect(mentionName("rest-api", "tr")).toBe("REST API");
  });
});
