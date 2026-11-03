"use client";

import { Download, Info, LoaderCircle, PenLine, RotateCcw, Shuffle } from "lucide-react";
import { useMemo, useState } from "react";
import type { ResultData } from "@/components/assistant/assistant-context";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { writeLetter } from "@/lib/engine/letter";
import type { CoverLetterOptions } from "@/lib/engine/schemas";
import { downloadBytes } from "@/lib/clipboard";
import { countWords, translate } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/provider";
import { CopyButton } from "./copy-button";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function CoverLetterPanel({ result }: { result: ResultData }) {
  const { t } = useI18n();
  const { analysis } = result;
  const [options, setOptions] = useState<CoverLetterOptions>(() => ({ tone: "formal", length: "medium", language: result.locale }));
  const [variant, setVariant] = useState(0);
  // null = show the generated draft; a string = the user's edited text.
  const [edited, setEdited] = useState<string | null>(null);
  const [pdfState, setPdfState] = useState<"idle" | "busy" | "failed">("idle");

  // The template engine is instant, so the draft simply follows the options.
  const draft = useMemo(() => writeLetter(result.letter, options, variant), [result.letter, options, variant]);
  const text = edited ?? draft;
  const words = countWords(text);

  function update(patch: Partial<CoverLetterOptions>) {
    setOptions((current) => ({ ...current, ...patch }));
  }

  async function downloadPdf() {
    setPdfState("busy");
    try {
      const { createLetterPdf, slugify } = await import("@/lib/letter-pdf");
      const language = options.language;
      const subtitle = translate(language, "letter.applyingFor", {
        job: analysis.company ? `${analysis.jobTitle} — ${analysis.company}` : analysis.jobTitle,
      });
      const bytes = await createLetterPdf({
        text,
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
          value={options.tone}
          onChange={(tone) => update({ tone })}
          options={[
            { value: "formal", label: t("letter.tone.formal") },
            { value: "friendly", label: t("letter.tone.friendly") },
          ]}
        />
        <Segmented
          name="length"
          label={t("letter.length")}
          value={options.length}
          onChange={(length) => update({ length })}
          options={[
            { value: "short", label: t("letter.length.short") },
            { value: "medium", label: t("letter.length.medium") },
            { value: "long", label: t("letter.length.long") },
          ]}
        />
        <Segmented
          name="language"
          label={t("letter.language")}
          value={options.language}
          onChange={(language) => update({ language })}
          options={[
            { value: "tr", label: t("letter.language.tr") },
            { value: "en", label: t("letter.language.en") },
          ]}
        />
        <div className="flex flex-col gap-2">
          <Button variant="secondary" onClick={() => setVariant((value) => value + 1)} disabled={edited !== null} data-testid="letter-variant">
            <Shuffle aria-hidden className="size-4" />
            {t("letter.variant")}
          </Button>
          {edited !== null ? (
            <Button variant="ghost" onClick={() => setEdited(null)} data-testid="letter-reset">
              <RotateCcw aria-hidden className="size-4" />
              {t("letter.reset")}
            </Button>
          ) : null}
        </div>
      </section>

      <section aria-labelledby="letter-editor-label" className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label id="letter-editor-label" htmlFor="letter-text" className="flex items-center gap-2 font-semibold text-ink">
            <PenLine aria-hidden className="size-[18px] text-ink-3" />
            {t("letter.editor")}
          </label>
          <div className="flex flex-wrap gap-2">
            <CopyButton text={text} label={t("letter.copy")} testId="letter-copy" />
            <Button variant="secondary" size="sm" onClick={() => void downloadPdf()} disabled={!text || pdfState === "busy"} data-testid="letter-pdf">
              {pdfState === "busy" ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <Download aria-hidden className="size-4" />}
              {pdfState === "busy" ? t("letter.pdfPreparing") : t("letter.pdf")}
            </Button>
          </div>
        </div>

        <p className="flex gap-2 rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-ink" data-testid="letter-note">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          {edited !== null ? t("letter.editedNote") : t("letter.engineNote")}
        </p>

        <textarea
          id="letter-text"
          value={text}
          onChange={(event) => setEdited(event.target.value)}
          rows={18}
          data-testid="letter-text"
          lang={options.language}
          className="min-h-[28rem] w-full resize-y rounded-2xl border border-line-strong bg-surface px-6 py-5 font-serif text-[16px] leading-[1.7] text-ink shadow-[var(--shadow-card)] focus:border-accent focus:ring-2 focus:ring-accent/25 focus:outline-none"
        />

        <p className="text-sm text-ink-2" data-testid="letter-words">
          {t("letter.words", { count: words })}
        </p>

        {pdfState === "failed" ? (
          <p role="alert" className="text-sm font-medium text-bad-ink">
            {t("letter.pdfFailed")}
          </p>
        ) : null}
      </section>
    </div>
  );
}
