import type { Analysis, Locale, Tone } from "@/lib/ai/schemas";

/** Everything the demo mode needs for one interface language. */
export interface DemoBundle {
  locale: Locale;
  cvText: string;
  jobText: string;
  analysis: Analysis;
  /** Pre-written cover letters (medium length) for each tone. */
  letters: Record<Tone, string>;
}
