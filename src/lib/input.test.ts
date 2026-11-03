import { describe, expect, it } from "vitest";
import { CV_MAX_CHARS, CV_MIN_CHARS, JOB_MIN_CHARS, cvStatus, jobStatus, lengthStatus, normalizeText } from "./input";

describe("normalizeText", () => {
  it("unifies newlines, trims and collapses blank lines", () => {
    expect(normalizeText("  Başlık\r\n\r\n\r\n\r\nSatır  \t\nSon  ")).toBe("Başlık\n\nSatır\nSon");
  });

  it("removes control and zero-width characters but keeps Turkish letters", () => {
    expect(normalizeText("Ça\u0000ğ​rı﻿ İşık Öğün")).toBe("Çağrı İşık Öğün");
  });

  it("composes decomposed characters (NFC) so they count once", () => {
    const decomposed = "ş" + "ğ"; // ş, ğ typed with combining marks
    expect(normalizeText(decomposed)).toBe("şğ");
    expect(normalizeText(decomposed)).toHaveLength(2);
  });
});

describe("length checks", () => {
  it("reports empty, too short, ok and too long", () => {
    expect(lengthStatus("", 2, 4)).toBe("empty");
    expect(lengthStatus("a", 2, 4)).toBe("too_short");
    expect(lengthStatus("abcd", 2, 4)).toBe("ok");
    expect(lengthStatus("abcde", 2, 4)).toBe("too_long");
  });

  it("applies the CV and job limits to normalized text", () => {
    expect(cvStatus("x".repeat(CV_MIN_CHARS - 1))).toBe("too_short");
    expect(cvStatus(`   ${"x".repeat(CV_MIN_CHARS)}   `)).toBe("ok");
    expect(cvStatus("x".repeat(CV_MAX_CHARS + 1))).toBe("too_long");
    // Trailing whitespace does not push a text over the limit.
    expect(cvStatus(`${"x".repeat(CV_MAX_CHARS)}\n\n\n   `)).toBe("ok");
    expect(jobStatus("y".repeat(JOB_MIN_CHARS))).toBe("ok");
    expect(jobStatus("   ")).toBe("empty");
  });
});
