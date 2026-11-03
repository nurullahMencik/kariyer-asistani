"use client";

import { Check, FileText, ListChecks, ScrollText } from "lucide-react";
import dynamic from "next/dynamic";
import { useI18n } from "@/lib/i18n/provider";
import { cvStatus, jobStatus } from "@/lib/input";
import { WORKSPACE_ID, useAssistant, type Step } from "./assistant-context";
import { AnalysisProgressCard } from "./analysis-progress";
import { CvStep } from "./cv-step";
import { ErrorCard } from "./error-card";
import { JobStep } from "./job-step";

// Results UI is only needed after an analysis (or the demo), so it loads as its own chunk.
const ResultsView = dynamic(() => import("@/components/results/results-view").then((module) => module.ResultsView), {
  ssr: false,
  loading: () => <div className="h-96 animate-pulse rounded-2xl bg-sunken" />,
});

const STEPS: ReadonlyArray<{ id: Step; icon: typeof FileText }> = [
  { id: "cv", icon: FileText },
  { id: "job", icon: ScrollText },
  { id: "results", icon: ListChecks },
];

function Stepper() {
  const { t } = useI18n();
  const { state, setStep } = useAssistant();
  const cvReady = cvStatus(state.cvText) === "ok";
  const jobReady = jobStatus(state.jobText) === "ok";
  const hasResults = state.analysis.status !== "idle";
  const currentIndex = STEPS.findIndex((step) => step.id === state.step);
  const reachable: Record<Step, boolean> = { cv: true, job: cvReady, results: hasResults };
  const done: Record<Step, boolean> = { cv: cvReady, job: cvReady && jobReady, results: state.analysis.status === "done" };

  return (
    <nav aria-label={t("steps.label")}>
      <p className="sr-only">{t("steps.position", { current: currentIndex + 1, total: STEPS.length })}</p>
      <ol className="grid grid-cols-3 gap-2">
        {STEPS.map(({ id, icon: Icon }, index) => {
          const current = id === state.step;
          const complete = done[id] && !current;
          return (
            <li key={id}>
              <button
                type="button"
                disabled={!reachable[id]}
                aria-current={current ? "step" : undefined}
                onClick={() => setStep(id)}
                data-testid={`step-${id}`}
                className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors disabled:cursor-not-allowed ${
                  current
                    ? "border-accent bg-accent-soft text-accent-ink"
                    : "border-line bg-surface text-ink-2 enabled:hover:border-line-strong enabled:hover:text-ink disabled:opacity-60"
                }`}
              >
                <span
                  className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                    current ? "bg-accent text-on-accent" : complete ? "bg-good text-white dark:text-canvas" : "bg-sunken text-ink-2"
                  }`}
                >
                  {complete ? <Check aria-hidden className="size-4" /> : index + 1}
                </span>
                <span className="flex min-w-0 items-center gap-1.5 text-sm font-medium">
                  <Icon aria-hidden className="hidden size-4 shrink-0 sm:block" />
                  <span className="truncate">{t(`steps.${id}`)}</span>
                  {complete ? <span className="sr-only">({t("steps.done")})</span> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function Workspace() {
  const { t } = useI18n();
  const { state } = useAssistant();
  const { analysis } = state;

  let content: React.ReactNode;
  if (state.step === "cv") content = <CvStep />;
  else if (state.step === "job") content = <JobStep />;
  else if (analysis.status === "running") content = <AnalysisProgressCard state={analysis} />;
  else if (analysis.status === "error") content = <ErrorCard error={analysis.error} />;
  else if (analysis.status === "done") content = <ResultsView result={analysis.result} />;
  else content = <JobStep />;

  return (
    <section id={WORKSPACE_ID} aria-label={t("steps.label")} className="mx-auto mt-16 max-w-6xl scroll-mt-20 px-4 sm:px-6">
      <div className="rounded-3xl border border-line bg-surface/70 p-2 shadow-[var(--shadow-card)] sm:p-4">
        <Stepper />
        <div className="mt-2 rounded-2xl border border-line bg-surface p-4 sm:mt-3 sm:p-8">{content}</div>
      </div>
    </section>
  );
}
