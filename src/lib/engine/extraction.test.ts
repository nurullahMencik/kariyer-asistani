import { describe, expect, it } from "vitest";
import { PAIRS } from "./__fixtures__/pairs";
import { buildCvProfile } from "./cv";
import { buildJobProfile, unitsFromLine } from "./job";
import { createMatcher } from "./skills";

const NOW = { year: 2026, month: 11 };

describe("skill extraction on CV / posting pairs", () => {
  it("has at least six pairs in both languages", () => {
    expect(PAIRS.length).toBeGreaterThanOrEqual(6);
    expect(PAIRS.some((pair) => pair.locale === "tr")).toBe(true);
    expect(PAIRS.some((pair) => pair.locale === "en")).toBe(true);
  });

  describe.each(PAIRS)("$id", (pair) => {
    const cv = buildCvProfile(pair.cv, NOW);
    const job = buildJobProfile(pair.job);
    const jobIds = new Set(job.units.flatMap((unit) => unit.ids));

    it("finds the expected skills in the CV", () => {
      for (const id of pair.cvSkills) expect(cv.skills.has(id), id).toBe(true);
    });
    it("has no false positives in the CV", () => {
      for (const id of pair.cvNot) expect(cv.skills.has(id), id).toBe(false);
    });
    it("finds what the posting asks for", () => {
      for (const id of pair.jobSkills) expect(jobIds.has(id), id).toBe(true);
    });
    it("has no false positives in the posting", () => {
      for (const id of pair.jobNot) expect(jobIds.has(id), id).toBe(false);
    });
  });
});

describe("posting structure", () => {
  const job = buildJobProfile(PAIRS[0]!.job);

  it("reads title, company, required years, education and language", () => {
    expect(job.title).toBe("Kıdemli Full-Stack Geliştirici (React & .NET)");
    expect(job.company).toBe("Rotaport Lojistik Teknolojileri");
    expect(job.minYears).toBe(5);
    expect(job.education).toMatchObject({ level: 3, relatedAccepted: true });
    expect(job.languages).toEqual([expect.objectContaining({ id: "english", level: "C1", explicit: true })]);
  });

  it("separates required, preferred and responsibilities", () => {
    const importance = (id: string) => job.units.find((unit) => unit.ids.includes(id))?.importance;
    expect(importance("azure")).toBe("required");
    expect(importance("kubernetes")).toBe("preferred");
    expect(importance("mentoring")).toBe("responsibility");
  });

  it("treats 'X veya Y' as alternatives and parenthesised examples as part of the skill", () => {
    const line = "Microsoft Azure (App Service, Azure Functions, Service Bus vb.) deneyimi; SQL Server veya PostgreSQL";
    const units = unitsFromLine(line, createMatcher(line)(line));
    expect(units).toEqual([
      { ids: ["azure"], any: false },
      { ids: ["sql-server", "postgresql"], any: true },
    ]);
  });

  it("drops a concept that its listed alternatives already imply", () => {
    const line = "RabbitMQ, Azure Service Bus veya Kafka ile mesaj tabanlı mimari";
    expect(unitsFromLine(line, createMatcher(line)(line))).toEqual([{ ids: ["rabbitmq", "azure-service-bus", "kafka"], any: true }]);
  });

  it("falls back to cue words when the posting has no headings", () => {
    const flat = buildJobProfile("Frontend Developer\nAcme Labs\nWe need React and TypeScript experience.\nVue is a plus.");
    expect(flat.structured).toBe(false);
    expect(flat.units.find((unit) => unit.ids.includes("react"))?.importance).toBe("required");
    expect(flat.units.find((unit) => unit.ids.includes("vue"))?.importance).toBe("preferred");
  });
});
