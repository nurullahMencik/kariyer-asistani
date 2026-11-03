// Input limits shared by the form (counters) and the AI layer (Zod validation).
// They bound the prompt size, so they are also a cost guard: a CV of 15k characters
// is roughly 4-5k input tokens, a posting of 8k characters roughly 2-3k tokens.
export const CV_MAX_CHARS = 15_000;
export const JOB_MAX_CHARS = 8_000;
export const CV_MIN_CHARS = 200;
export const JOB_MIN_CHARS = 120;

/** Upload size limit for CV files (PDF/DOCX/TXT); text is extracted in the browser. */
export const CV_FILE_MAX_BYTES = 5 * 1024 * 1024;

/**
 * Normalizes pasted or extracted text before it is counted and sent:
 * NFC (so "ş" typed as s + combining cedilla counts as one character), unified newlines,
 * no control characters, no trailing spaces and at most one blank line in a row.
 */
export function normalizeText(raw: string): string {
  return raw
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/ /g, " ")
    // eslint-disable-next-line no-control-regex -- stripping control characters is the point
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f​﻿]/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export type LengthStatus = "empty" | "too_short" | "ok" | "too_long";

export function lengthStatus(text: string, min: number, max: number): LengthStatus {
  const length = text.length;
  if (length === 0) return "empty";
  if (length < min) return "too_short";
  if (length > max) return "too_long";
  return "ok";
}

export function cvStatus(text: string): LengthStatus {
  return lengthStatus(normalizeText(text), CV_MIN_CHARS, CV_MAX_CHARS);
}

export function jobStatus(text: string): LengthStatus {
  return lengthStatus(normalizeText(text), JOB_MIN_CHARS, JOB_MAX_CHARS);
}
