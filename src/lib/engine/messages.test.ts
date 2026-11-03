import { describe, expect, it } from "vitest";
import { M } from "./messages";

// English uses a possessive ("Elif's CV") where Turkish uses the plain name; both are always provided.
const placeholders = (text: string) =>
  [...text.matchAll(/\{(\w+)\}/g)].map((match) => (match[1] === "whose" ? "who" : match[1])).sort();

describe("engine messages", () => {
  it("have the same keys and placeholders in Turkish and English", () => {
    expect(Object.keys(M.en).sort()).toEqual(Object.keys(M.tr).sort());
    for (const key of Object.keys(M.tr) as Array<keyof typeof M.tr>) {
      expect(placeholders(M.en[key]), key).toEqual(placeholders(M.tr[key]));
    }
  });
});
