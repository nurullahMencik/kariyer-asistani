"use client";

import { CircleAlert, Download, LoaderCircle, PenLine, Sparkles, Square } from "lucide-react";
import { useState } from "react";
import { useAssistant } from "@/components/assistant/assistant-context";
import { errorMessage } from "@/components/assistant/error-message";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { modelInfo } from "@/lib/ai/models";
import { LETTER_WORD_TARGETS } from "@/lib/ai/prompts";
import type { Analysis } from "@/lib/ai/schemas";
import { downloadBytes } from "@/lib/clipboard";
import { countWords, formatNumber, formatUsd, translate } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/provider";
import { CopyButton } from "./copy-button";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function CoverLetterPanel({ analysis }: { analysis: Analysis }) {
  const { t, locale } = useI18n();
  const { state, apiKey, setLetterOptions, setLetterText, generateLetter, stopLetter } = useAssistant();
  const { letter } = state;
  const [pdfState, setPdfState] = useState<"idle" | "busy" | "failed">("idle");

  const streaming = letter.status === "thinking" || letter.status === "writing";
  const words = countWords(letter.text);
  const target = LETTER_WORD_TARGETS[letter.options.length];
  const isDemoResult = state.analysis.status === "done" && state.analysis.result.source === "demo";
  const demoMode = !apiKey && isDemoResult;

  const generateLabel = demoMode ? t("letter.showSample") : letter.text ? t("letter.regenerate") : t("letter.generate");

  let status = "";
  if (letter.status === "thinking") status = t("letter.status.thinking");
  else if (letter.status === "writing") status = t("letter.status.writing", { count: words });
  else if (letter.status === "done" && letter.text) status = t("letter.status.done", { count: words });
  else if (letter.status === "stopped") status = t("letter.status.stopped", { count: words });

  async function downloadPdf() {
    setPdfState("busy");
    try {
      const { createLetterPdf, slugify } = await import("@/lib/letter-pdf");
      const language = letter.options.language;
      const subtitle = translate(language, "letter.applyingFor", {
        job: analysis.company ? `${analysis.jobTitle} — ${analysis.company}` : analysis.jobTitle,
      });
      const bytes = await createLetterPdf({
        text: letter.text,
        title: `${translate(language, "letter.pdfTitle")} · ${analysis.jobTitle}`,
        candidateName: analysis.candidateName || undefined,
        subtitle,
        language,
        loadFont: async (file) => new Uint8Array(await (await fetch(`${BASE_PATH}/fonts/${file}`)).arrayBuffer()),
      });
      const name = [translate(language, "letter.pdfFile"), slugify(analysis.company || analysis.jobTitle)].filter(Boolean).join("-");
      downloadBytes(bytes, `${name}.pdf`, "application/pdf");
      setPdfState("idle");
    } catch {
      setPdfState("failed");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <section aria-labelledby="letter-settings" className="flex flex-col gap-5 rounded-2xl border border-line bg-sunken/50 p-5 lg:self-start">
        <h3 id="letter-settings" className="font-semibold text-ink">
          {t("letter.settings")}
        </h3>
        <Segmented
          name="tone"
          label={t("letter.tone")}
          value={letter.options.tone}
          disabled={streaming}
          onChange={(tone) => setLetterOptions({ tone })}
          options={[
            { value: "formal", label: t("letter.tone.formal") },
            { value: "friendly", label: t("letter.tone.friendly") },
          ]}
        />
        <Segmented
          name="length"
          label={t("letter.length")}
          value={letter.options.length}
          disabled={streaming}
          onChange={(length) => setLetterOptions({ length })}
          options={[
            { value: "short", label: t("letter.length.short") },
            { value: "medium", label: t("letter.length.medium") },
            { value: "long", label: t("letter.length.long") },
          ]}
        />
        <Segmented
          name="language"
          label={t("letter.language")}
          value={letter.options.language}
          disabled={streaming}
          onChange={(language) => setLetterOptions({ language })}
          options={[
            { value: "tr", label: t("letter.language.tr") },
            { value: "en", label: t("letter.language.en") },
          ]}
        />
        {streaming ? (
          <Button variant="secondary" onClick={stopLetter} data-testid="letter-stop">
            <Square aria-hidden className="size-4" />
            {t("letter.stop")}
          </Button>
        ) : (
          <Button onClick={() => void generateLetter()} data-testid="letter-generate">
            <Sparkles aria-hidden className="size-4" />
            {generateLabel}
          </Button>
        )}
        {letter.live && !streaming ? (
          <p className="text-xs text-ink-3" data-testid="letter-usage">
            {modelInfo(letter.live.model).label} ·{" "}
            {t("results.usage", {
              input: formatNumber(locale, letter.live.usage.inputTokens + letter.live.usage.cacheReadTokens + letter.live.usage.cacheWriteTokens),
              output: formatNumber(locale, letter.live.usage.outputTokens),
              cost: formatUsd(locale, letter.live.costUsd),
            })}
            {letter.live.usage.cacheReadTokens > 0 ? ` · ${t("results.cached", { count: formatNumber(locale, letter.live.usage.cacheReadTokens) })}` : ""}
          </p>
        ) : null}
      </section>

      <section aria-labelledby="letter-editor-label" className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label id="letter-editor-label" htmlFor="letter-text" className="flex items-center gap-2 font-semibold text-ink">
            <PenLine aria-hidden className="size-[18px] text-ink-3" />
            {t("letter.editor")}
          </label>
          <div className="flex flex-wrap gap-2">
            <CopyButton text={letter.text} label={t("letter.copy")} testId="letter-copy" />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void downloadPdf()}
              disabled={!letter.text || streaming || pdfState === "busy"}
              data-testid="letter-pdf"
            >
              {pdfState === "busy" ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <Download aria-hidden className="size-4" />}
              {pdfState === "busy" ? t("letter.pdfPreparing") : t("letter.pdf")}
            </Button>
          </div>
        </div>

        {letter.source === "demo" ? (
          <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-ink" data-testid="letter-demo-note">
            {t("letter.demoNote")}
          </p>
        ) : null}

        {streaming ? (
          <div
            role="progressbar"
            aria-label={t("letter.status.thinking")}
            aria-valuemin={0}
            aria-valuemax={target.max}
            aria-valuenow={Math.min(words, target.max)}
            className="h-1.5 overflow-hidden rounded-full bg-accent-soft"
            data-testid="letter-progress"
          >
            {letter.status === "thinking" ? (
              <div className="h-full w-1/3 animate-[indeterminate_1.2s_ease-in-out_infinite] rounded-full bg-accent" />
            ) : (
              <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${Math.min(100, (words / target.max) * 100)}%` }} />
            )}
          </div>
        ) : null}

        <div className="relative">
          <textarea
            id="letter-text"
            value={letter.text}
            readOnly={streaming}
            onChange={(event) => setLetterText(event.target.value)}
            placeholder={t("letter.empty")}
            rows={18}
            data-testid="letter-text"
            aria-busy={streaming || undefined}
            className="min-h-[28rem] w-full resize-y rounded-2xl border border-line-strong bg-surface px-6 py-5 font-serif text-[16px] leading-[1.7] text-ink shadow-[var(--shadow-card)] placeholder:font-sans placeholder:text-[15px] placeholder:text-ink-3 focus:border-accent focus:ring-2 focus:ring-accent/25 focus:outline-none read-only:bg-sunken/40"
          />
        </div>

        <div className="flex min-h-5 flex-wrap items-center justify-between gap-2 text-sm">
          <p role="status" aria-live="polite" className="text-ink-2" data-testid="letter-status" data-status={letter.status}>
            {letter.status === "thinking" ? <LoaderCircle aria-hidden className="mr-1.5 inline size-4 animate-spin text-accent" /> : null}
            {status}
          </p>
          {letter.truncated ? <p className="font-medium text-warn-ink">{t("letter.status.truncated")}</p> : null}
        </div>

        {letter.status === "error" && letter.error ? (
          <p role="alert" className="flex gap-2 rounded-xl border border-bad/30 bg-bad-soft px-4 py-3 text-sm text-bad-ink" data-testid="letter-error">
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            {errorMessage(t, letter.error)}
          </p>
        ) : null}
        {pdfState === "failed" ? (
          <p role="alert" className="text-sm font-medium text-bad-ink">
            {t("letter.pdfFailed")}
          </p>
        ) : null}
      </section>
    </div>
  );
}
