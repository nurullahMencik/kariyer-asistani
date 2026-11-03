import { describe, expect, it } from "vitest";
import { en } from "./en";
import { countWords, formatUsd, translate } from "./index";
import { tr } from "./tr";

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

describe("dictionaries", () => {
  it("have the same keys in Turkish and English", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(tr).sort());
  });

  it("use the same placeholders in both languages", () => {
    for (const key of Object.keys(tr) as Array<keyof typeof tr>) {
      expect(placeholders(en[key]), key).toEqual(placeholders(tr[key]));
    }
  });

  it("contain no empty strings and real Turkish characters", () => {
    for (const value of [...Object.values(tr), ...Object.values(en)]) expect(value.trim()).not.toBe("");
    expect(tr["app.name"]).toBe("Kariyer Asistanı");
    expect(tr["hero.title"]).toMatch(/ğ|ş|ı|ü|ö|ç/);
  });
});

describe("helpers", () => {
  it("interpolates variables and leaves unknown ones visible", () => {
    expect(translate("tr", "length.counter", { count: "1.234", max: "15.000" })).toBe("1.234 / 15.000 karakter");
    expect(translate("en", "progress.stage.interview", { count: 4 })).toBe("Writing interview questions (4/10)");
    expect(translate("en", "length.counter", { count: 1 })).toBe("1 / {max} characters");
  });

  it("formats dollar amounts per locale", () => {
    expect(formatUsd("en", 0.216)).toBe("$0.22");
    expect(formatUsd("en", 0.0054)).toBe("$0.005");
    expect(formatUsd("tr", 0.216)).toMatch(/0,22/);
  });

  it("counts words across lines and Turkish text", () => {
    expect(countWords("  Sayın İşe Alım Ekibi,\n\nGünde 300 binden  fazla ")).toBe(8);
    expect(countWords("   ")).toBe(0);
  });
});
