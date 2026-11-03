import { CvExtractError } from "./errors";

/**
 * Extracts the text layer of a PDF with unpdf (a small wrapper around PDF.js's
 * serverless build that runs in the browser without a separate worker file).
 * The library is imported on demand, so it only loads when someone uploads a PDF.
 * Scanned PDFs have no text layer; the caller reports them as "empty".
 */
export async function extractPdfText(bytes: Uint8Array): Promise<string> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  let pdf: Awaited<ReturnType<typeof getDocumentProxy>>;
  try {
    // PDF.js may detach the buffer it is given, so it gets a copy.
    pdf = await getDocumentProxy(bytes.slice());
  } catch (cause) {
    throw new CvExtractError("corrupt", { cause });
  }
  try {
    const { text } = await extractText(pdf, { mergePages: true });
    return text;
  } catch (cause) {
    throw new CvExtractError("corrupt", { cause });
  } finally {
    void pdf.loadingTask.destroy();
  }
}
