export type CvExtractErrorCode = "unsupported_type" | "too_large" | "empty" | "corrupt";

export class CvExtractError extends Error {
  readonly code: CvExtractErrorCode;
  constructor(code: CvExtractErrorCode, options: { cause?: unknown } = {}) {
    super(code, options);
    this.name = "CvExtractError";
    this.code = code;
  }
}
