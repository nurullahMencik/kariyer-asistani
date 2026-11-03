"use client";

import { Building2, Cpu, FileText, GraduationCap, ListChecks, LoaderCircle, MessagesSquare, RotateCcw, Sparkles, TriangleAlert, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { RESULTS_HEADING_ID, WORKSPACE_ID, useAssistant, type ResultData } from "@/components/assistant/assistant-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TabPanel, Tabs, type TabItem } from "@/components/ui/tabs";
import { MODEL_LABEL } from "@/lib/engine/model";
import { formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/provider";
import { CoverLetterPanel } from "./cover-letter";
import { ImprovementsPanel } from "./improvements";
import { InterviewPanel } from "./interview";
import { OverviewPanel } from "./overview";
import { SkillsPanel } from "./skills";

type TabId = "overview" | "skills" | "improvements" | "letter" | "interview";

export function ResultsView({ result }: { result: ResultData }) {
  const { t, locale } = useI18n();
  const { state, newAnalysis, setSemantic } = useAssistant();
  const [tab, setTab] = useState<TabId>("overview");
  const headingRef = useRef<HTMLHeadingElement>(null);

  // New results scroll into view (now that their height is known) and move keyboard and
  // screen reader focus to their heading.
  useEffect(() => {
    if (state.resultsFocus === 0) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(WORKSPACE_ID)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    headingRef.current?.focus({ preventScroll: true });
  }, [state.resultsFocus]);
  const { analysis } = result;

  const items: TabItem<TabId>[] = [
    { id: "overview", label: t("tabs.overview"), icon: <Sparkles aria-hidden className="size-4" /> },
    { id: "skills", label: t("tabs.skills"), icon: <ListChecks aria-hidden className="size-4" />, count: analysis.missingSkills.length },
    { id: "improvements", label: t("tabs.improvements"), icon: <GraduationCap aria-hidden className="size-4" />, count: analysis.cvImprovements.length },
    { id: "letter", label: t("tabs.letter"), icon: <FileText aria-hidden className="size-4" /> },
    { id: "interview", label: t("tabs.interview"), icon: <MessagesSquare aria-hidden className="size-4" />, count: analysis.interviewQuestions.length },
  ];

  const { meta } = result;
  const semantic = state.semantic;
  return (
    <div className="flex flex-col gap-2" data-testid="results" data-sample={result.sample ? "true" : "false"} data-score={result.analysis.overallScore}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 ref={headingRef} id={RESULTS_HEADING_ID} tabIndex={-1} className="text-xl font-semibold tracking-tight text-ink focus:outline-none">
              {t("results.title")}
            </h2>
            <Badge tone={meta.mode === "semantic" ? "good" : "accent"}>
              <Cpu aria-hidden className="size-3.5" />
              <span data-testid="result-mode" data-mode={meta.mode}>
                {meta.mode === "semantic" ? t("results.mode.semantic", { model: MODEL_LABEL }) : t("results.mode.lexical")}
              </span>
            </Badge>
            {result.sample ? <Badge tone="neutral">{t("results.sample")}</Badge> : null}
          </div>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-2">
            <span className="inline-flex items-center gap-1.5 font-medium text-ink">
              <Building2 aria-hidden className="size-4 text-ink-3" />
              {analysis.jobTitle}
              {analysis.company ? <span className="font-normal text-ink-2">· {analysis.company}</span> : null}
            </span>
            {analysis.candidateName ? (
              <span className="inline-flex items-center gap-1.5">
                <UserRound aria-hidden className="size-4 text-ink-3" />
                {analysis.candidateName}
              </span>
            ) : null}
          </p>
          <p className="mt-1.5 text-xs text-ink-3" data-testid="result-duration">
            {t("results.computed", { ms: formatNumber(locale, meta.durationMs) })}
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={newAnalysis}>
          <RotateCcw aria-hidden className="size-4" />
          {t("action.newAnalysis")}
        </Button>
      </div>

      {semantic.enabled && semantic.status === "loading" && meta.mode === "lexical" ? (
        <div role="status" aria-live="polite" className="mt-3 flex flex-col gap-2 rounded-xl border border-accent/25 bg-accent-soft px-4 py-3 text-sm text-accent-ink" data-testid="model-progress">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-medium">
              <LoaderCircle aria-hidden className="size-4 animate-spin" />
              {semantic.progress && semantic.progress.total > 0
                ? t("model.loading", {
                    loaded: formatNumber(locale, Math.round(semantic.progress.loaded / 1_000_000)),
                    total: formatNumber(locale, Math.round(semantic.progress.total / 1_000_000)),
                  })
                : t("model.preparing")}
            </span>
            <Button variant="ghost" size="sm" onClick={() => setSemantic(false)}>
              {t("model.cancel")}
            </Button>
          </div>
          {semantic.progress && semantic.progress.total > 0 ? (
            <div
              role="progressbar"
              aria-label={t("semantic.label")}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round((semantic.progress.loaded / semantic.progress.total) * 100)}
              className="h-1.5 overflow-hidden rounded-full bg-surface"
            >
              <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${(semantic.progress.loaded / semantic.progress.total) * 100}%` }} />
            </div>
          ) : null}
          <p className="text-xs">{t("model.loadingNote")}</p>
        </div>
      ) : null}
      {semantic.enabled && semantic.status === "failed" ? (
        <p role="status" className="mt-3 flex items-center gap-2 rounded-xl border border-warn/40 bg-warn-soft px-4 py-3 text-sm text-warn-ink" data-testid="model-failed">
          <TriangleAlert aria-hidden className="size-4 shrink-0" />
          {t("model.failed")}
        </p>
      ) : null}

      <div className="mt-4">
        <Tabs items={items} selected={tab} onSelect={setTab} label={t("results.tabs")} idPrefix="results" />
        <TabPanel id="overview" idPrefix="results" selected={tab}>
          <OverviewPanel analysis={analysis} />
        </TabPanel>
        <TabPanel id="skills" idPrefix="results" selected={tab}>
          <SkillsPanel analysis={analysis} />
        </TabPanel>
        <TabPanel id="improvements" idPrefix="results" selected={tab}>
          <ImprovementsPanel analysis={analysis} />
        </TabPanel>
        <TabPanel id="letter" idPrefix="results" selected={tab}>
          <CoverLetterPanel key={result.locale} result={result} />
        </TabPanel>
        <TabPanel id="interview" idPrefix="results" selected={tab}>
          <InterviewPanel analysis={analysis} />
        </TabPanel>
      </div>
    </div>
  );
}
