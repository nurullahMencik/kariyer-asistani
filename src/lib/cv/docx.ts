import { strFromU8, unzipSync } from "fflate";
import { CvExtractError } from "./errors";

// A .docx file is a zip of XML parts. For a CV only the text matters, so instead of a
// full Word parser this reads word/document.xml (plus headers, where many CVs keep the
// name and contact line) with fflate (~8 kB) and a few regular expressions.

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function decodeEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (match, entity: string) => {
    if (entity[0] === "#") {
      const code = entity[1]?.toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return ENTITIES[entity.toLowerCase()] ?? match;
  });
}

/** Converts one WordprocessingML part to plain text: paragraphs become lines, cells are separated by " | ". */
export function wordXmlToText(xml: string): string {
  const body = xml
    // Drop deleted revisions and field instructions (e.g. HYPERLINK "…"), keep visible text.
    .replace(/<w:del\b[\s\S]*?<\/w:del>/g, "")
    .replace(/<w:instrText\b[\s\S]*?<\/w:instrText>/g, "");

  const paragraphs: string[] = [];
  for (const paragraph of body.match(/<w:p[\s>][\s\S]*?<\/w:p>|<w:p\/>/g) ?? []) {
    const bullet = /<w:numPr>/.test(paragraph) ? "• " : "";
    // Only visible runs count: <w:t> text, tabs and line breaks, in document order.
    let text = "";
    for (const token of paragraph.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:(?:br|cr)\b[^>]*\/>/g)) {
      if (token[1] !== undefined) text += token[1];
      else text += token[0].startsWith("<w:tab") ? "\t" : "\n";
    }
    const line = decodeEntities(text).replace(/[ \t]+/g, " ").trim();
    paragraphs.push(line ? bullet + line : "");
  }

  return paragraphs.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

// Table rows: join the cell paragraphs of one row with " | " so a skills table stays readable.
function tableAwareText(xml: string): string {
  return xml.replace(/<w:tr\b[\s\S]*?<\/w:tr>/g, (row) => {
    const cells = row.match(/<w:tc\b[\s\S]*?<\/w:tc>/g) ?? [];
    const joined = cells.map((cell) => wordXmlToText(cell).replace(/\n+/g, " ")).filter(Boolean).join(" | ");
    // Re-wrap as a single paragraph so the outer pass emits it as one line.
    return `<w:p><w:r><w:t>${joined.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</w:t></w:r></w:p>`;
  });
}

export function extractDocxText(bytes: Uint8Array): string {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes, {
      filter: (file) => /^word\/(document|header\d*)\.xml$/.test(file.name),
    });
  } catch (cause) {
    throw new CvExtractError("corrupt", { cause });
  }
  const document = files["word/document.xml"];
  if (!document) throw new CvExtractError("corrupt");

  const headers = Object.keys(files)
    .filter((name) => name.startsWith("word/header"))
    .sort()
    .map((name) => wordXmlToText(strFromU8(files[name]!)))
    .filter(Boolean);

  const main = wordXmlToText(tableAwareText(strFromU8(document)));
  const unique = headers.filter((header) => !main.includes(header));
  return [...unique, main].join("\n\n").trim();
}
