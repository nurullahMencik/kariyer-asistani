"use client";

import { ArrowLeft, ShieldCheck, Sparkles, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { MODEL_DOWNLOAD_MB, MODEL_LABEL } from "@/lib/engine/model";
import { useI18n } from "@/lib/i18n/provider";
import { JOB_MAX_CHARS, JOB_MIN_CHARS, cvStatus, jobStatus } from "@/lib/input";
import { useAssistant } from "./assistant-context";
import { DocumentField } from "./document-field";

export function JobStep() {
  const { t } = useI18n();
  const { state, setJob, setStep, loadSample, analyze, setSemantic } = useAssistant();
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

      <div className="flex flex-col gap-4 rounded-xl border border-line bg-sunken/70 p-4">
        <Switch
          id="semantic-switch"
          testId="semantic-switch"
          checked={state.semantic.enabled}
          onChange={setSemantic}
          label={t("semantic.label")}
          description={
            <>
              {t("semantic.description", { model: MODEL_LABEL, size: MODEL_DOWNLOAD_MB })}{" "}
              {state.semantic.cached ? <span className="font-medium text-good-ink">{t("semantic.cached")}</span> : t("semantic.mobileNote")}
            </>
          }
        />
        <p className="flex items-center gap-2 border-t border-line pt-3 text-sm text-ink-2">
          <ShieldCheck aria-hidden className="size-4 shrink-0 text-good" />
          {t("analyze.note")}
        </p>
      </div>

      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={() => setStep("cv")}>
          <ArrowLeft aria-hidden className="size-4" />
          {t("action.back")}
        </Button>
        <Button onClick={analyze} disabled={!ready} data-testid="analyze">
          <Sparkles aria-hidden className="size-4" />
          {t("action.analyze")}
        </Button>
      </div>
    </div>
  );
}
