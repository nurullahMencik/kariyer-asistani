"use client";

import { Check, LoaderCircle, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ANALYSIS_STAGES, stageIndex } from "@/lib/ai/progress";
import { useI18n } from "@/lib/i18n/provider";
import { useAssistant, type AnalysisState } from "./assistant-context";

export function AnalysisProgressCard({ state }: { state: Extract<AnalysisState, { status: "running" }> }) {
  const { t } = useI18n();
  const { cancelAnalysis } = useAssistant();
  const [now, setNow] = useState(() => Date.now());
  const { progress } = state;
  const current = stageIndex(progress.stage);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.round((now - state.startedAt) / 1000));

  const stageLabel = (stage: (typeof ANALYSIS_STAGES)[number]) =>
    stage === "interview" ? t("progress.stage.interview", { count: progress.questions }) : t(`progress.stage.${stage}`);

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6 py-4" data-testid="analysis-progress">
      <div className="flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-ink">
          <LoaderCircle aria-hidden className="size-5 animate-spin text-accent" />
          {t("progress.title")}
        </h2>
        <span className="text-sm text-ink-3 tabular-nums">{t("progress.elapsed", { seconds })}</span>
      </div>

      <div
        role="progressbar"
        aria-label={t("progress.title")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress.percent}
        aria-valuetext={`${progress.percent}% · ${stageLabel(progress.stage)}`}
        className="h-2.5 overflow-hidden rounded-full bg-accent-soft"
      >
        <div className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out" style={{ width: `${progress.percent}%` }} />
      </div>

      <ol className="flex flex-col gap-2.5" aria-live="polite">
        {ANALYSIS_STAGES.map((stage, index) => {
          const done = index < current;
          const active = index === current;
          return (
            <li key={stage} className={`flex items-center gap-3 text-sm ${done ? "text-ink-2" : active ? "font-medium text-ink" : "text-ink-3"}`}>
              <span
                className={`grid size-6 place-items-center rounded-full ${
                  done ? "bg-good-soft text-good-ink" : active ? "bg-accent-soft text-accent-ink" : "bg-sunken"
                }`}
              >
                {done ? <Check aria-hidden className="size-3.5" /> : active ? <LoaderCircle aria-hidden className="size-3.5 animate-spin" /> : null}
              </span>
              {active || done ? stageLabel(stage) : <span aria-hidden>{stageLabel(stage)}</span>}
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p className="text-sm text-ink-3">{t("progress.note")}</p>
        <Button variant="secondary" size="sm" onClick={cancelAnalysis}>
          <X aria-hidden className="size-4" />
          {t("action.cancel")}
        </Button>
      </div>
    </div>
  );
}
