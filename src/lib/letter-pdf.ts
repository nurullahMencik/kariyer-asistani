// Builds the cover letter PDF in the browser with pdf-lib. A real font (Source Serif 4,
// SIL OFL, subset on embed) is used because the 14 standard PDF fonts cannot encode
// Turkish letters such as ğ, ş and ı. Everything here is loaded on demand.

export interface LetterPdfInput {
  text: string;
  title: string;
  candidateName?: string | undefined;
  subtitle?: string | undefined;
  language: "tr" | "en";
  /** Loads a font file by name, e.g. "SourceSerif4-Regular.ttf". */
  loadFont: (file: string) => Promise<Uint8Array>;
}

const PAGE = { width: 595.28, height: 841.89 }; // A4 in points
const MARGIN = { x: 68, top: 72, bottom: 72 };
const BODY = { size: 11, leading: 16.5, paragraphGap: 9 };

export type Measure = (text: string) => number;

/** Greedy word wrap; words longer than a line are broken by character. */
export function wrapLine(text: string, maxWidth: number, measure: Measure): string[] {
  const words = text.split(/\s+/u).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (measure(candidate) <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);
    if (measure(word) <= maxWidth) {
      current = word;
      continue;
    }
    // Hard-break an over-long token (a URL, for example).
    let chunk = "";
    for (const char of word) {
      if (measure(chunk + char) > maxWidth && chunk) {
        lines.push(chunk);
        chunk = char;
      } else {
        chunk += char;
      }
    }
    current = chunk;
  }
  if (current) lines.push(current);
  return lines;
}

export async function createLetterPdf(input: LetterPdfInput): Promise<Uint8Array> {
  const [{ PDFDocument, rgb }, { default: fontkit }] = await Promise.all([import("pdf-lib"), import("@pdf-lib/fontkit")]);

  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const [regularBytes, boldBytes] = await Promise.all([
    input.loadFont("SourceSerif4-Regular.ttf"),
    input.loadFont("SourceSerif4-SemiBold.ttf"),
  ]);
  const regular = await pdf.embedFont(regularBytes, { subset: true });
  const bold = await pdf.embedFont(boldBytes, { subset: true });

  pdf.setTitle(input.title);
  if (input.candidateName) pdf.setAuthor(input.candidateName);
  pdf.setCreator("Kariyer Asistanı");
  pdf.setProducer("Kariyer Asistanı (pdf-lib)");
  pdf.setLanguage(input.language === "tr" ? "tr-TR" : "en-US");

  const ink = rgb(0.11, 0.12, 0.15);
  const muted = rgb(0.38, 0.4, 0.45);
  const maxWidth = PAGE.width - MARGIN.x * 2;

  let page = pdf.addPage([PAGE.width, PAGE.height]);
  let y = PAGE.height - MARGIN.top;

  if (input.candidateName) {
    page.drawText(input.candidateName, { x: MARGIN.x, y, size: 16, font: bold, color: ink });
    y -= 20;
  }
  if (input.subtitle) {
    for (const line of wrapLine(input.subtitle, maxWidth, (text) => regular.widthOfTextAtSize(text, 9.5))) {
      page.drawText(line, { x: MARGIN.x, y, size: 9.5, font: regular, color: muted });
      y -= 13;
    }
  }
  if (input.candidateName || input.subtitle) {
    y -= 6;
    page.drawLine({
      start: { x: MARGIN.x, y },
      end: { x: PAGE.width - MARGIN.x, y },
      thickness: 0.6,
      color: rgb(0.82, 0.83, 0.86),
    });
    y -= 26;
  }

  const measure: Measure = (text) => regular.widthOfTextAtSize(text, BODY.size);
  const paragraphs = input.text.replace(/\r\n?/g, "\n").split(/\n{2,}/);
  paragraphs.forEach((paragraph, index) => {
    // Single newlines inside a paragraph (e.g. "Saygılarımla,\nElif Kaya") stay line breaks.
    for (const rawLine of paragraph.split("\n")) {
      const lines = rawLine.trim() ? wrapLine(rawLine, maxWidth, measure) : [""];
      for (const line of lines) {
        if (y < MARGIN.bottom) {
          page = pdf.addPage([PAGE.width, PAGE.height]);
          y = PAGE.height - MARGIN.top;
        }
        if (line) page.drawText(line, { x: MARGIN.x, y, size: BODY.size, font: regular, color: ink });
        y -= BODY.leading;
      }
    }
    if (index < paragraphs.length - 1) y -= BODY.paragraphGap;
  });

  return pdf.save();
}

export function slugify(value: string): string {
  const map: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
  return value
    .toLocaleLowerCase("tr-TR")
    .replace(/[çğıöşü]/g, (char) => map[char] ?? char)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}
