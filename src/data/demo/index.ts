import type { Locale } from "@/lib/ai/schemas";
import type { DemoBundle } from "./types";

export type { DemoBundle };

/** The demo content is a separate chunk: it only loads when someone asks for the example. */
export async function loadDemo(locale: Locale): Promise<DemoBundle> {
  return locale === "en" ? (await import("./en")).demoEn : (await import("./tr")).demoTr;
}
