"use client";

import { ChevronDown, FileUser, HelpCircle, ListOrdered } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Analysis, QuestionCategory } from "@/lib/engine/schemas";
import { useI18n } from "@/lib/i18n/provider";

const CATEGORY_TONE: Record<QuestionCategory, "accent" | "good" | "warn" | "neutral"> = {
  technical: "accent",
  behavioral: "good",
  situational: "warn",
  motivation: "neutral",
};

export function InterviewPanel({ analysis }: { analysis: Analysis }) {
  const { t } = useI18n();
  const questions = analysis.interviewQuestions;
  const [open, setOpen] = useState<Set<number>>(() => new Set([0]));
  const allOpen = open.size === questions.length;

  function toggle(index: number, isOpen: boolean) {
    setOpen((current) => {
      const next = new Set(current);
      if (isOpen) next.add(index);
      else next.delete(index);
      return next;
    });
  }

  return (
    <section aria-labelledby="interview-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="interview-title" className="font-semibold text-ink">
            {t("interview.title")}
          </h3>
          <p className="mt-1 max-w-3xl text-sm text-ink-2">{t("interview.subtitle")}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setOpen(allOpen ? new Set() : new Set(questions.map((_, index) => index)))}>
          {allOpen ? t("interview.collapseAll") : t("interview.expandAll")}
        </Button>
      </div>
      <ol className="mt-5 flex flex-col gap-3" data-testid="interview-questions">
        {questions.map((item, index) => (
          <li key={item.question}>
            <details
              open={open.has(index)}
              onToggle={(event) => toggle(index, event.currentTarget.open)}
              className="group rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)] open:border-line-strong"
            >
              <summary className="flex cursor-pointer list-none items-start gap-3 rounded-2xl p-4 sm:p-5">
                <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-sunken text-sm font-semibold text-ink-2 tabular-nums">
                  {index + 1}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-2">
                  <Badge tone={CATEGORY_TONE[item.category]} className="self-start">
                    {t(`interview.category.${item.category}`)}
                  </Badge>
                  <span className="leading-relaxed font-medium text-ink">{item.question}</span>
                </span>
                <ChevronDown aria-hidden className="mt-1 size-5 shrink-0 text-ink-3 transition-transform group-open:rotate-180" />
              </summary>
              <div className="grid gap-4 border-t border-line px-4 pt-4 pb-5 sm:px-5 md:grid-cols-[1fr_1.3fr]">
                <div className="flex flex-col gap-4">
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-ink-3 uppercase">
                      <HelpCircle aria-hidden className="size-3.5" />
                      {t("interview.why")}
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{item.whyAsked}</p>
                  </div>
                  {item.cvExamples.length > 0 ? (
                    <div>
                      <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-ink-3 uppercase">
                        <FileUser aria-hidden className="size-3.5" />
                        {t("interview.examples")}
                      </p>
                      <ul className="mt-1.5 flex flex-col gap-1.5 text-sm text-ink-2">
                        {item.cvExamples.map((example) => (
                          <li key={example} className="rounded-lg bg-accent-soft px-3 py-1.5 text-accent-ink">
                            {example}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-ink-3 uppercase">
                    <ListOrdered aria-hidden className="size-3.5" />
                    {t("interview.outline")}
                  </p>
                  <ol className="mt-1.5 flex list-decimal flex-col gap-1.5 pl-5 text-sm leading-relaxed text-ink marker:text-ink-3">
                    {item.answerOutline.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ol>
                </div>
              </div>
            </details>
          </li>
        ))}
      </ol>
    </section>
  );
}
