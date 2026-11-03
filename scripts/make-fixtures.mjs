// Generates the CV fixtures used by the unit and e2e tests: `npm run fixtures`.
// - test/fixtures/sample-cv.pdf      two pages, embedded font, Turkish characters
// - test/fixtures/sample-cv.docx     header, paragraphs, bullet list, table, tracked deletion
// - test/fixtures/scanned-cv.pdf     a page with no text layer (like a scanned CV)
import { readFile, writeFile, mkdir } from "node:fs/promises";
import fontkit from "@pdf-lib/fontkit";
import { strToU8, zipSync } from "fflate";
import { PDFDocument, rgb } from "pdf-lib";

const OUT = new URL("../test/fixtures/", import.meta.url);
await mkdir(OUT, { recursive: true });

// ----------------------------------------------------------------------------- PDF
async function makePdf() {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  // Fixed dates keep the output byte-identical between runs.
  pdf.setCreationDate(new Date("2026-01-01T00:00:00Z"));
  pdf.setModificationDate(new Date("2026-01-01T00:00:00Z"));
  pdf.setTitle("Deniz Aksoy - CV");
  const regular = await pdf.embedFont(await readFile(new URL("../public/fonts/SourceSerif4-Regular.ttf", import.meta.url)), {
    subset: true,
  });
  const bold = await pdf.embedFont(await readFile(new URL("../public/fonts/SourceSerif4-SemiBold.ttf", import.meta.url)), {
    subset: true,
  });

  const pages = [
    [
      ["Deniz Aksoy", bold, 20],
      ["Kıdemli Frontend Geliştirici · İzmir", regular, 12],
      ["deniz.aksoy@example.com · +90 555 000 00 00", regular, 10],
      ["", regular, 10],
      ["DENEYİM", bold, 13],
      ["Çağrı Yazılım — Frontend Geliştirici (2021 – Günümüz)", bold, 11],
      ["React ve TypeScript ile müşteri paneli geliştirdim; sayfa yüklenme süresini %38 azalttım.", regular, 11],
      ["Ödeme akışını yeniden tasarladım, dönüşüm oranı %12 arttı.", regular, 11],
    ],
    [
      ["EĞİTİM", bold, 13],
      ["Ege Üniversitesi — Bilgisayar Mühendisliği (2017 – 2021)", regular, 11],
      ["", regular, 10],
      ["BECERİLER", bold, 13],
      ["React, Next.js, TypeScript, Node.js, PostgreSQL, Docker, Jest, Playwright", regular, 11],
      ["Diller: Türkçe (ana dil), İngilizce (C1)", regular, 11],
    ],
  ];

  for (const lines of pages) {
    const page = pdf.addPage([595.28, 841.89]); // A4
    let y = 790;
    for (const [text, font, size] of lines) {
      if (text) page.drawText(text, { x: 56, y, size, font, color: rgb(0.1, 0.1, 0.12) });
      y -= size + 10;
    }
  }
  return pdf.save({ useObjectStreams: false });
}

async function makeScannedPdf() {
  const pdf = await PDFDocument.create();
  pdf.setCreationDate(new Date("2026-01-01T00:00:00Z"));
  pdf.setModificationDate(new Date("2026-01-01T00:00:00Z"));
  const page = pdf.addPage([595.28, 841.89]);
  // Only shapes, no text layer: what a scanned image-only CV looks like to a text extractor.
  page.drawRectangle({ x: 56, y: 700, width: 300, height: 40, color: rgb(0.2, 0.2, 0.2) });
  page.drawRectangle({ x: 56, y: 640, width: 420, height: 12, color: rgb(0.6, 0.6, 0.6) });
  return pdf.save({ useObjectStreams: false });
}

// ----------------------------------------------------------------------------- DOCX
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';

const esc = (value) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const run = (text, { bold = false } = {}) =>
  `<w:r>${bold ? "<w:rPr><w:b/></w:rPr>" : ""}<w:t xml:space="preserve">${esc(text)}</w:t></w:r>`;
const paragraph = (...runs) => `<w:p><w:pPr><w:spacing w:after="120"/></w:pPr>${runs.join("")}</w:p>`;
const bullet = (text) => `<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr>${run(text)}</w:p>`;
const cell = (text) => `<w:tc><w:tcPr><w:tcW w:w="4000" w:type="dxa"/></w:tcPr>${paragraph(run(text))}</w:tc>`;

function makeDocx() {
  const body = [
    paragraph(run("Profil", { bold: true })),
    paragraph(run("Ürün odaklı, erişilebilirliğe önem veren frontend geliştirici. React & TypeScript ile 5 yıl deneyim.")),
    paragraph(run("Deneyim", { bold: true })),
    paragraph(run("Çağrı Yazılım"), "<w:r><w:tab/></w:r>", run("2021 – Günümüz")),
    bullet("Tasarım sistemini sıfırdan kurdum; 40+ bileşen, Storybook ile belgelendi."),
    bullet("Lighthouse performans puanını 62'den 94'e çıkardım."),
    // A tracked deletion must not appear in the extracted text.
    `<w:p><w:del w:id="1" w:author="x" w:date="2026-01-01T00:00:00Z"><w:r><w:delText>SİLİNMİŞ SATIR</w:delText></w:r></w:del>${run("Mentorluk: 3 stajyer geliştirici.")}</w:p>`,
    paragraph(run("Beceriler", { bold: true })),
    `<w:tbl><w:tblPr><w:tblW w:w="8000" w:type="dxa"/></w:tblPr><w:tr>${cell("Diller")}${cell("TypeScript, JavaScript, C#")}</w:tr><w:tr>${cell("Araçlar")}${cell("Next.js, Node.js, Docker")}</w:tr></w:tbl>`,
    paragraph(run("İletişim: deniz.aksoy@example.com · İzmir")),
  ].join("");

  const files = {
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
    "word/_rels/document.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/></Relationships>`,
    "word/header1.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:hdr ${W}>${paragraph(run("Deniz Aksoy — Kıdemli Frontend Geliştirici", { bold: true }))}</w:hdr>`,
    "word/document.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document ${W}><w:body>${body}<w:sectPr><w:headerReference w:type="default" r:id="rId1"/></w:sectPr></w:body></w:document>`,
  };
  const entries = Object.fromEntries(
    Object.entries(files).map(([name, content]) => [name, [strToU8(content), { mtime: new Date("2026-01-01T00:00:00Z") }]]),
  );
  return zipSync(entries, { level: 6 });
}

await writeFile(new URL("sample-cv.pdf", OUT), await makePdf());
await writeFile(new URL("scanned-cv.pdf", OUT), await makeScannedPdf());
await writeFile(new URL("sample-cv.docx", OUT), makeDocx());
console.log("Fixtures written to test/fixtures/");
