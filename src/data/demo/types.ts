import type { Locale } from "@/lib/engine/schemas";

/** The sample CV and job posting for one interface language. */
export interface DemoBundle {
  locale: Locale;
  cvText: string;
  jobText: string;
}
