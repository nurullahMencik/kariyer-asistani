"use client";

import { ArrowDown, Info } from "lucide-react";
import type { Analysis } from "@/lib/engine/schemas";
import { useI18n } from "@/lib/i18n/provider";
import { CopyButton } from "./copy-button";

export function ImprovementsPanel({ analysis }: { analysis: Analysis }) {
  const { t } = useI18n();
  return (
    <section aria-labelledby="improvements-title">
      <h3 id="improvements-title" className="font-semibold text-ink">
        {t("improvements.title")}
      </h3>
      <p className="mt-1 max-w-3xl text-sm text-ink-2">{t("improvements.subtitle")}</p>
      <ol className="mt-5 flex flex-col gap-5">
        {analysis.cvImprovements.map((item, index) => (
          <li key={`${item.section}-${index}`} className="rounded-2xl border border-line bg-surface p-5 shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-medium text-ink-2">
                <span className="mr-2 inline-grid size-6 place-items-center rounded-full bg-accent-soft text-xs font-semibold text-accent-ink">
                  {index + 1}
                </span>
                {item.section}
              </p>
              <CopyButton text={item.after} label={t("improvements.copy")} />
            </div>
            <div className="mt-4 grid gap-3">
              <div className="rounded-xl border border-line bg-sunken/60 p-4">
                <p className="text-xs font-semibold tracking-wide text-ink-3 uppercase">{t("improvements.before")}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">{item.before}</p>
              </div>
              <ArrowDown aria-hidden className="mx-auto size-4 text-ink-3" />
              <div className="rounded-xl border border-good/30 bg-good-soft p-4">
                <p className="text-xs font-semibold tracking-wide text-good-ink uppercase">{t("improvements.after")}</p>
                <p className="mt-1 text-[15px] leading-relaxed font-medium text-ink">{item.after}</p>
              </div>
            </div>
            <p className="mt-3 flex gap-2 text-sm leading-relaxed text-ink-2">
              <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-3" />
              <span>
                <span className="font-medium text-ink">{t("improvements.reason")}: </span>
                {item.reason}
              </span>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
