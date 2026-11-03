"use client";

import { ArrowLeft, CircleAlert, KeyRound, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { useAssistant, type UiError } from "./assistant-context";
import { errorMessage } from "./error-message";

export function ErrorCard({ error }: { error: UiError }) {
  const { t } = useI18n();
  const { analyze, setStep, showDemo, openKeyDialog } = useAssistant();
  const keyProblem = error.code === "invalid_key" || error.code === "permission" || error.code === "missing_key";

  return (
    <div role="alert" className="mx-auto flex max-w-xl flex-col gap-5 py-4" data-testid="analysis-error" data-code={error.code}>
      <div className="flex gap-3">
        <CircleAlert aria-hidden className="mt-0.5 size-6 shrink-0 text-bad" />
        <div>
          <h2 className="text-lg font-semibold text-ink">{t("error.title")}</h2>
          <p className="mt-1 text-ink-2">{errorMessage(t, error)}</p>
          {error.requestId ? <p className="mt-2 font-mono text-xs text-ink-3">{t("error.requestId", { id: error.requestId })}</p> : null}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {keyProblem ? (
          <Button onClick={() => openKeyDialog("manual")}>
            <KeyRound aria-hidden className="size-4" />
            {t("action.enterKey")}
          </Button>
        ) : (
          <Button onClick={() => void analyze()}>
            <RotateCcw aria-hidden className="size-4" />
            {t("action.retry")}
          </Button>
        )}
        <Button variant="secondary" onClick={() => setStep("job")}>
          <ArrowLeft aria-hidden className="size-4" />
          {t("action.back")}
        </Button>
        <Button variant="ghost" onClick={() => void showDemo()}>
          {t("action.showDemo")}
        </Button>
      </div>
    </div>
  );
}
