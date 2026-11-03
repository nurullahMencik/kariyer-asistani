"use client";

import { LoaderCircle } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";

export function AnalysisProgressCard() {
  const { t } = useI18n();
  return (
    <div role="status" aria-live="polite" className="mx-auto flex max-w-xl flex-col items-center gap-4 py-10 text-center" data-testid="analysis-progress">
      <LoaderCircle aria-hidden className="size-8 animate-spin text-accent" />
      <h2 className="text-xl font-semibold tracking-tight text-ink">{t("progress.title")}</h2>
      <p className="text-ink-2">{t("progress.text")}</p>
      <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-accent-soft">
        <div className="h-full w-1/3 animate-[indeterminate_1.2s_ease-in-out_infinite] rounded-full bg-accent" />
      </div>
    </div>
  );
}
