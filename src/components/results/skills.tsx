"use client";

import { CircleCheck, CircleDashed, Clock3, Lightbulb } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Analysis, Impact } from "@/lib/engine/schemas";
import { useI18n } from "@/lib/i18n/provider";

const IMPACT_TONE: Record<Impact, "bad" | "warn" | "neutral"> = { high: "bad", medium: "warn", low: "neutral" };

export function SkillsPanel({ analysis }: { analysis: Analysis }) {
  const { t } = useI18n();
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
      <section aria-labelledby="matched-title">
        <h3 id="matched-title" className="flex items-center gap-2 font-semibold text-ink">
          <CircleCheck aria-hidden className="size-[18px] text-good" />
          {t("skills.matched")}
          <span className="text-sm font-normal text-ink-3">({analysis.matchedSkills.length})</span>
        </h3>
        <ul className="mt-4 divide-y divide-line rounded-2xl border border-line">
          {analysis.matchedSkills.map((item) => (
            <li key={item.skill} className="p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-ink">{item.skill}</span>
                <Badge tone={item.importance === "required" ? "accent" : "neutral"}>
                  {item.importance === "required" ? t("skills.required") : t("skills.preferred")}
                </Badge>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{item.evidence}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="missing-title" data-testid="missing-skills">
        <h3 id="missing-title" className="flex items-center gap-2 font-semibold text-ink">
          <CircleDashed aria-hidden className="size-[18px] text-warn" />
          {t("skills.missing")}
          <span className="text-sm font-normal text-ink-3">({analysis.missingSkills.length})</span>
        </h3>
        {analysis.missingSkills.length === 0 ? <p className="mt-4 text-sm text-ink-2">{t("skills.none")}</p> : null}
        <ul className="mt-4 flex flex-col gap-4">
          {analysis.missingSkills.map((item) => (
            <li key={item.skill} className="rounded-2xl border border-line bg-surface p-5 shadow-[var(--shadow-card)]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-ink">{item.skill}</span>
                <Badge tone={item.importance === "required" ? "accent" : "neutral"}>
                  {item.importance === "required" ? t("skills.required") : t("skills.preferred")}
                </Badge>
                <Badge tone={IMPACT_TONE[item.impact]}>{t(`skills.impact.${item.impact}`)}</Badge>
              </div>
              <div className="mt-3 rounded-xl bg-sunken/70 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-ink-3 uppercase">
                  <Lightbulb aria-hidden className="size-3.5 text-accent" />
                  {t("skills.howToClose")}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink">{item.howToClose}</p>
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-sm text-ink-2">
                <Clock3 aria-hidden className="size-4 text-ink-3" />
                <span className="text-ink-3">{t("skills.time")}:</span> {item.timeToClose}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
