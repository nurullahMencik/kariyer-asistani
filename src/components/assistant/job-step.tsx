"use client";

import { ArrowLeft, KeyRound, Sparkles, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { modelInfo } from "@/lib/ai/models";
import { useI18n } from "@/lib/i18n/provider";
import { JOB_MAX_CHARS, JOB_MIN_CHARS, cvStatus, jobStatus } from "@/lib/input";
import { useAssistant } from "./assistant-context";
import { DocumentField } from "./document-field";

export function JobStep() {
  const { t } = useI18n();
  const { state, apiKey, model, setJob, setStep, loadSample, analyze, showDemo, openKeyDialog } = useAssistant();
  const ready = jobStatus(state.jobText) === "ok" && cvStatus(state.cvText) === "ok";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-ink">{t("job.title")}</h2>
          <p className="mt-1 text-sm text-ink-2">{t("job.subtitle")}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => void loadSample("job")} data-testid="sample-job">
          <Wand2 aria-hidden className="size-4" />
          {t("job.sample")}
        </Button>
      </div>

      <DocumentField
        id="job-text"
        label={t("job.text.label")}
        placeholder={t("job.text.placeholder")}
        value={state.jobText}
        onChange={setJob}
        min={JOB_MIN_CHARS}
        max={JOB_MAX_CHARS}
      />

      <div className="rounded-xl border border-line bg-sunken/70 p-4 text-sm text-ink-2">
        {apiKey ? (
          <p className="flex flex-wrap items-center gap-2">
            <span aria-hidden className="size-2 rounded-full bg-good" />
            <span className="font-medium text-ink">{t("analyze.live", { model: modelInfo(model).label })}</span>
            <span>{t("analyze.privacy")}</span>
          </p>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p>{t("analyze.demoOnly")}</p>
            <div className="flex shrink-0 gap-2">
              <Button variant="secondary" size="sm" onClick={() => openKeyDialog("manual")}>
                <KeyRound aria-hidden className="size-4" />
                {t("action.enterKey")}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => void showDemo()}>
                {t("action.showDemo")}
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={() => setStep("cv")}>
          <ArrowLeft aria-hidden className="size-4" />
          {t("action.back")}
        </Button>
        <Button onClick={() => void analyze()} disabled={!ready} data-testid="analyze">
          <Sparkles aria-hidden className="size-4" />
          {t("action.analyze")}
        </Button>
      </div>
    </div>
  );
}
