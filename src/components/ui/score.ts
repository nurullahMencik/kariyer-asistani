import type { MessageKey } from "@/lib/i18n";

export type ScoreBand = "excellent" | "strong" | "partial" | "weak";
export type ScoreTone = "good" | "warn" | "bad";

export function scoreBand(score: number): ScoreBand {
  if (score >= 90) return "excellent";
  if (score >= 75) return "strong";
  if (score >= 60) return "partial";
  return "weak";
}

export function scoreTone(score: number): ScoreTone {
  const band = scoreBand(score);
  return band === "weak" ? "bad" : band === "partial" ? "warn" : "good";
}

export const BAND_LABEL: Record<ScoreBand, MessageKey> = {
  excellent: "score.band.excellent",
  strong: "score.band.strong",
  partial: "score.band.partial",
  weak: "score.band.weak",
};

/** Fill and track classes: the track is a lighter step of the fill's own hue. */
export const TONE_CLASSES: Record<ScoreTone, { stroke: string; track: string; fill: string; trackFill: string }> = {
  good: { stroke: "stroke-good", track: "stroke-good-track", fill: "bg-good", trackFill: "bg-good-track" },
  warn: { stroke: "stroke-warn", track: "stroke-warn-track", fill: "bg-warn", trackFill: "bg-warn-track" },
  bad: { stroke: "stroke-bad", track: "stroke-bad-track", fill: "bg-bad", trackFill: "bg-bad-track" },
};
