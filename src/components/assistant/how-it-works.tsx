"use client";

import { ClipboardPaste, FileUp, ListChecks } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";

export function HowItWorks() {
  const { t } = useI18n();
  const steps = [
    { icon: FileUp, title: t("how.1.title"), text: t("how.1.text") },
    { icon: ClipboardPaste, title: t("how.2.title"), text: t("how.2.text") },
    { icon: ListChecks, title: t("how.3.title"), text: t("how.3.text") },
  ];
  return (
    <section id="how" aria-labelledby="how-title" className="mx-auto max-w-6xl scroll-mt-20 px-4 sm:px-6">
      <h2 id="how-title" className="text-2xl font-semibold tracking-tight text-ink">
        {t("how.title")}
      </h2>
      <ol className="mt-6 grid gap-4 md:grid-cols-3">
        {steps.map(({ icon: Icon, title, text }, index) => (
          <li key={title} className="rounded-2xl border border-line bg-surface p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-lg bg-accent-soft text-accent-ink">
                <Icon aria-hidden className="size-[18px]" />
              </span>
              <span className="text-sm font-medium text-ink-3">{index + 1}</span>
            </div>
            <h3 className="mt-4 font-semibold text-ink">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
