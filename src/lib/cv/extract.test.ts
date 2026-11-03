import { readFileSync } from "node:fs";
import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { CV_FILE_MAX_BYTES } from "@/lib/input";
import { extractDocxText, wordXmlToText } from "./docx";
import { CvExtractError, detectCvKind, extractCvText } from "./extract";

const fixture = (name: string) => new Uint8Array(readFileSync(new URL(`../../../test/fixtures/${name}`, import.meta.url)));

async function expectCode(promise: Promise<unknown>, code: CvExtractError["code"]) {
  await expect(promise).rejects.toSatisfy((error: unknown) => error instanceof CvExtractError && error.code === code);
}

describe("extractCvText", () => {
  it("extracts every page of a PDF, Turkish characters included", async () => {
    const { kind, text } = await extractCvText({ name: "cv.pdf", type: "application/pdf", bytes: fixture("sample-cv.pdf") });
    expect(kind).toBe("pdf");
    expect(text).toContain("Deniz Aksoy");
    expect(text).toContain("Kıdemli Frontend Geliştirici · İzmir");
    expect(text).toContain("Ödeme akışını yeniden tasarladım, dönüşüm oranı %12 arttı.");
    // second page
    expect(text).toContain("Ege Üniversitesi — Bilgisayar Mühendisliği (2017 – 2021)");
    expect(text).toContain("Diller: Türkçe (ana dil), İngilizce (C1)");
  });

  it("extracts a DOCX: header, bullets, table rows, entities; skips tracked deletions", async () => {
    const { kind, text } = await extractCvText({ name: "CV.DOCX", type: "", bytes: fixture("sample-cv.docx") });
    expect(kind).toBe("docx");
    const lines = text.split("\n");
    expect(lines[0]).toBe("Deniz Aksoy — Kıdemli Frontend Geliştirici");
    expect(text).toContain("React & TypeScript ile 5 yıl deneyim.");
    expect(text).toContain("Çağrı Yazılım 2021 – Günümüz");
    expect(lines).toContain("• Lighthouse performans puanını 62'den 94'e çıkardım.");
    expect(lines).toContain("Diller | TypeScript, JavaScript, C#");
    expect(lines).toContain("Araçlar | Next.js, Node.js, Docker");
    expect(text).toContain("Mentorluk: 3 stajyer geliştirici.");
    expect(text).not.toContain("SİLİNMİŞ");
  });

  it("reads plain text files as UTF-8", async () => {
    const bytes = new TextEncoder().encode("﻿Ayşe Yılmaz\r\nÜrün Yöneticisi, 6 yıl deneyim, Jira ve SQL\r\n");
    const { kind, text } = await extractCvText({ name: "cv.txt", type: "text/plain", bytes });
    expect(kind).toBe("txt");
    expect(text).toBe("Ayşe Yılmaz\nÜrün Yöneticisi, 6 yıl deneyim, Jira ve SQL");
  });

  it("reports a PDF without a text layer (scanned) as empty", async () => {
    await expectCode(extractCvText({ name: "scan.pdf", type: "application/pdf", bytes: fixture("scanned-cv.pdf") }), "empty");
  });

  it("rejects unsupported, oversized and corrupt files", async () => {
    await expectCode(extractCvText({ name: "cv.doc", type: "application/msword", bytes: new Uint8Array(10) }), "unsupported_type");
    await expectCode(extractCvText({ name: "photo.png", type: "image/png", bytes: new Uint8Array(10) }), "unsupported_type");
    const big = new Uint8Array(CV_FILE_MAX_BYTES + 1);
    big.set([0x25, 0x50, 0x44, 0x46]);
    await expectCode(extractCvText({ name: "big.pdf", type: "application/pdf", bytes: big }), "too_large");
    // A renamed file: the extension says PDF, the bytes do not.
    await expectCode(extractCvText({ name: "fake.pdf", type: "application/pdf", bytes: strToU8("hello world") }), "corrupt");
    const truncatedPdf = fixture("sample-cv.pdf").slice(0, 400);
    await expectCode(extractCvText({ name: "cut.pdf", type: "application/pdf", bytes: truncatedPdf }), "corrupt");
    const zipWithoutDocument = zipSync({ "hello.txt": strToU8("hi") });
    await expectCode(extractCvText({ name: "empty.docx", type: "", bytes: zipWithoutDocument }), "corrupt");
  });
});

describe("docx helpers", () => {
  it("detects the kind by extension first, then MIME type", () => {
    expect(detectCvKind("cv.PDF", "")).toBe("pdf");
    expect(detectCvKind("cv", "application/vnd.openxmlformats-officedocument.wordprocessingml.document")).toBe("docx");
    expect(detectCvKind("cv.md", "")).toBe("txt");
    expect(detectCvKind("cv.pages", "")).toBeNull();
  });

  it("keeps only visible run text and decodes entities", () => {
    const xml =
      '<w:body><w:p><w:r><w:t>A &amp; B &lt;C&gt; &#x15F;&#305;</w:t></w:r><w:r><w:tab/></w:r><w:r><w:instrText>HYPERLINK "x"</w:instrText></w:r>' +
      '<w:r><w:t xml:space="preserve"> son</w:t></w:r></w:p><w:p/><w:p><w:r><w:t>iki</w:t><w:br/><w:t>satır</w:t></w:r></w:p></w:body>';
    expect(wordXmlToText(xml)).toBe("A & B <C> şı son\n\niki\nsatır");
  });

  it("fails cleanly on bytes that are not a zip", () => {
    expect(() => extractDocxText(strToU8("PK\u0003\u0004 not really a zip"))).toThrow(CvExtractError);
  });
});
