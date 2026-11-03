"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { copyText } from "@/lib/clipboard";
import { useI18n } from "@/lib/i18n/provider";

export function CopyButton({ text, label, testId }: { text: string; label: string; testId?: string }) {
  const { t } = useI18n();
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <>
      <Button variant="secondary" size="sm" data-testid={testId} onClick={async () => setState((await copyText(text)) ? "done" : "failed")}>
        {state === "done" ? <Check aria-hidden className="size-4 text-good" /> : <Copy aria-hidden className="size-4" />}
        {state === "done" ? t("copy.done") : label}
      </Button>
      <span role="status" aria-live="polite" className="sr-only">
        {state === "done" ? t("letter.copied") : state === "failed" ? t("letter.copyFailed") : ""}
      </span>
    </>
  );
}
