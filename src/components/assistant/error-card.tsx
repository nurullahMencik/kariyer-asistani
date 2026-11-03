"use client";

import { ArrowLeft, CircleAlert, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { useAssistant } from "./assistant-context";

export function ErrorCard() {
  const { t } = useI18n();
  const { analyze, setStep } = useAssistant();
  return (
    <div role="alert" className="mx-auto flex max-w-xl flex-col gap-5 py-4" data-testid="analysis-error">
      <div className="flex gap-3">
        <CircleAlert aria-hidden className="mt-0.5 size-6 shrink-0 text-bad" />
        <div>
          <h2 className="text-lg font-semibold text-ink">{t("error.title")}</h2>
          <p className="mt-1 text-ink-2">{t("error.text")}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={analyze}>
          <RotateCcw aria-hidden className="size-4" />
          {t("action.retry")}
        </Button>
        <Button variant="secondary" onClick={() => setStep("job")}>
          <ArrowLeft aria-hidden className="size-4" />
          {t("action.back")}
        </Button>
      </div>
    </div>
  );
}
