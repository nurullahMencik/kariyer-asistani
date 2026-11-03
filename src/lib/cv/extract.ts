import { CV_FILE_MAX_BYTES, normalizeText } from "@/lib/input";
import { extractDocxText } from "./docx";
import { CvExtractError } from "./errors";
import { extractPdfText } from "./pdf";

export type CvFileKind = "pdf" | "docx" | "txt";

export interface CvFile {
  name: string;
  type: string;
  bytes: Uint8Array;
}

export const ACCEPTED_CV_TYPES = ".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain";

/** Decides by extension first (browsers report odd MIME types for .docx), then by MIME type. */
export function detectCvKind(name: string, type: string): CvFileKind | null {
  const extension = name.toLowerCase().split(".").pop() ?? "";
  if (extension === "pdf" || type === "application/pdf") return "pdf";
  if (extension === "docx" || type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    return "docx";
  }
  if (extension === "txt" || extension === "md" || type === "text/plain") return "txt";
  return null;
}

// Every PDF starts with "%PDF-", every docx (zip) with "PK\x03\x04".
function hasSignature(kind: CvFileKind, bytes: Uint8Array): boolean {
  if (kind === "pdf") return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
  if (kind === "docx") return bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  return true;
}

/**
 * Extracts plain text from a CV file entirely in the browser: the file is never uploaded
 * anywhere. The text is returned in full (never silently cut); the form shows the
 * character limit and lets the user shorten it.
 */
export async function extractCvText(file: CvFile): Promise<{ kind: CvFileKind; text: string }> {
  const kind = detectCvKind(file.name, file.type);
  if (!kind) throw new CvExtractError("unsupported_type");
  if (file.bytes.byteLength > CV_FILE_MAX_BYTES) throw new CvExtractError("too_large");
  if (!hasSignature(kind, file.bytes)) throw new CvExtractError("corrupt");

  let raw: string;
  if (kind === "pdf") raw = await extractPdfText(file.bytes);
  else if (kind === "docx") raw = extractDocxText(file.bytes);
  else raw = new TextDecoder("utf-8").decode(file.bytes);

  const text = normalizeText(raw);
  if (text.length < 30) throw new CvExtractError("empty");
  return { kind, text };
}

export { CvExtractError };
