"use client";

import { CircleCheck, CircleAlert, ShieldAlert, TriangleAlert } from "lucide-react";
import { BAND_LABEL, TONE_CLASSES, scoreBand, scoreTone } from "@/components/ui/score";
import { ScoreRing } from "@/components/ui/score-ring";
import type { Analysis, BreakdownKey } from "@/lib/engine/schemas";
import { useI18n } from "@/lib/i18n/provider";

const WEIGHTS: Record<BreakdownKey, number> = { technical: 40, experience: 30, education: 15, language: 15 };
const ORDER: BreakdownKey[] = ["technical", "experience", "education", "language"];

const BAND_ICON = { good: CircleCheck, warn: TriangleAlert, bad: CircleAlert } as const;
const BAND_TEXT = { good: "text-good-ink", warn: "text-warn-ink", bad: "text-bad-ink" } as const;

export function OverviewPanel({ analysis }: { analysis: Analysis }) {
  const { t } = useI18n();
  const score = analysis.overallScore;
  const tone = scoreTone(score);
  const band = t(BAND_LABEL[scoreBand(score)]);
  const BandIcon = BAND_ICON[tone];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-line bg-sunken/50 p-6 text-center" data-testid="score-card">
        <p className="text-xs font-medium tracking-wide text-ink-3 uppercase">{t("score.label")}</p>
        <ScoreRing score={score} label={t("score.aria", { score, band })} caption="/ 100" />
        <p className={`inline-flex items-center gap-1.5 font-semibold ${BAND_TEXT[tone]}`} data-testid="score-band">
          <BandIcon aria-hidden className="size-[18px]" />
          {band}
        </p>
        <p className="text-[15px] leading-relaxed font-medium text-pretty text-ink">{analysis.verdict}</p>
      </div>

      <div className="flex flex-col gap-6">
        <section aria-labelledby="breakdown-title">
          <h3 id="breakdown-title" className="font-semibold text-ink">
            {t("breakdown.title")}
          </h3>
          <ul className="mt-4 flex flex-col gap-5">
            {ORDER.map((key) => {
              const item = analysis.breakdown[key];
              const classes = TONE_CLASSES[scoreTone(item.score)];
              const label = t(`breakdown.${key}`);
              return (
                <li key={key}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-medium text-ink">
                      {label} <span className="font-normal text-ink-3">· {t("breakdown.weight", { weight: WEIGHTS[key] })}</span>
                    </span>
                    <span className="font-semibold text-ink tabular-nums">{item.score}</span>
                  </div>
                  <div
                    role="meter"
                    aria-label={label}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={item.score}
                    className={`mt-2 h-2 rounded-full ${classes.trackFill}`}
                  >
                    <div className={`h-2 rounded-full ${classes.fill}`} style={{ width: `${item.score}%` }} />
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-ink-2">{item.rationale}</p>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section aria-labelledby="summary-title" className="rounded-2xl border border-line p-5 lg:col-span-2">
        <h3 id="summary-title" className="sr-only">
          {t("tabs.overview")}
        </h3>
        <p className="leading-relaxed text-pretty text-ink">{analysis.summary}</p>
        <h4 className="mt-5 text-sm font-semibold text-ink">{t("strengths.title")}</h4>
        <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {analysis.strengths.map((strength) => (
            <li key={strength} className="flex gap-2.5 text-sm leading-relaxed text-ink-2">
              <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-good" />
              {strength}
            </li>
          ))}
        </ul>
        <p className="mt-5 text-sm text-ink-3">
          {t("overview.quick", { matched: analysis.matchedSkills.length, missing: analysis.missingSkills.length })}
        </p>
      </section>

      {analysis.inputWarnings.length > 0 ? (
        <section aria-labelledby="warnings-title" className="rounded-2xl border border-warn/40 bg-warn-soft p-5 lg:col-span-2" data-testid="input-warnings">
          <h3 id="warnings-title" className="flex items-center gap-2 font-semibold text-warn-ink">
            <ShieldAlert aria-hidden className="size-[18px]" />
            {t("warnings.title")}
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-6 text-sm text-warn-ink">
            {analysis.inputWarnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
