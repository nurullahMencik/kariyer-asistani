import { readFile } from "node:fs/promises";
import { extractText, getDocumentProxy } from "unpdf";
import { describe, expect, it } from "vitest";
import { createLetterPdf, slugify, wrapLine } from "./letter-pdf";

const loadFont = async (file: string) => new Uint8Array(await readFile(new URL(`../../public/fonts/${file}`, import.meta.url)));

describe("wrapLine", () => {
  const measure = (text: string) => text.length; // one unit per character

  it("wraps on word boundaries", () => {
    expect(wrapLine("bir iki üç dört beş", 8, measure)).toEqual(["bir iki", "üç dört", "beş"]);
  });

  it("hard-breaks words longer than a line", () => {
    expect(wrapLine("https://example.com/çok-uzun-adres", 10, measure)).toEqual([
      "https://ex",
      "ample.com/",
      "çok-uzun-a",
      "dres",
    ]);
  });
});

const LETTER = `Sayın İşe Alım Ekibi,

Rotaport Lojistik Teknolojileri bünyesindeki Kıdemli Full-Stack Geliştirici pozisyonuna başvurmak istiyorum. Dört yılı aşkın süredir React, Next.js ve ASP.NET Core ile üretim ortamında çalışıyorum; bu deneyimin ekibinize doğrudan katkı sağlayacağına inanıyorum.

Pixelhane Ajans'ta 15'ten fazla kurumsal web sitesi ve kampanya sayfasını React ile geliştirdim. Ayrıca e-ticaret müşterileri için Next.js ve TypeScript ile yönetim paneli geliştirdim; ölçülebilir performans iyileştirmeleri sağladım ve ekibe yeni katılan geliştiricilere kod incelemelerinde rehberlik ettim.

Ekibinize nasıl katkı sağlayabileceğimi bir görüşmede konuşmaktan memnuniyet duyarım.

Saygılarımla,
Elif Kaya`;

describe("createLetterPdf", () => {
  it("creates a PDF whose text layer keeps Turkish characters", async () => {
    const bytes = await createLetterPdf({
      text: LETTER,
      title: "Ön Yazı",
      candidateName: "Elif Kaya",
      subtitle: "Başvuru: Kıdemli Full-Stack Geliştirici — Rotaport",
      language: "tr",
      loadFont,
    });
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    const pdf = await getDocumentProxy(bytes);
    const { text } = await extractText(pdf, { mergePages: true });
    expect(text).toContain("Elif Kaya");
    expect(text).toContain("Sayın İşe Alım Ekibi,");
    expect(text).toContain("Saygılarımla,");
    expect(text).toContain("Başvuru: Kıdemli Full-Stack Geliştirici");
    const metadata = await pdf.getMetadata();
    expect((metadata.info as { Title?: string }).Title).toBe("Ön Yazı");
  });

  it("flows long letters onto more pages", async () => {
    const long = Array.from({ length: 12 }, () => LETTER).join("\n\n");
    const pdf = await getDocumentProxy(await createLetterPdf({ text: long, title: "x", language: "tr", loadFont }));
    expect(pdf.numPages).toBeGreaterThan(1);
  });
});

describe("slugify", () => {
  it("makes Turkish names file-name safe", () => {
    expect(slugify("Rotaport Lojistik Teknolojileri — İstanbul")).toBe("rotaport-lojistik-teknolojileri-istanbul");
    expect(slugify("Çağrı Şükür Öğün")).toBe("cagri-sukur-ogun");
  });
});
