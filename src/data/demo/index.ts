import type { Locale } from "@/lib/engine/schemas";
import type { DemoBundle } from "./types";

export type { DemoBundle };

/** The sample texts are a separate chunk: they only load when someone asks for the example. */
export async function loadDemo(locale: Locale): Promise<DemoBundle> {
  return locale === "en" ? (await import("./en")).demoEn : (await import("./tr")).demoTr;
}
