"use client";

import { ArrowRight, FileUp, LoaderCircle, Wand2 } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/provider";
import { CV_MAX_CHARS, CV_MIN_CHARS, cvStatus } from "@/lib/input";
import { useAssistant } from "./assistant-context";
import { DocumentField } from "./document-field";

type FileState =
  | { status: "idle" }
  | { status: "reading"; name: string }
  | { status: "read"; name: string; count: number }
  | { status: "error"; message: string };

const ACCEPT = ".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain";

export function CvStep() {
  const { t, locale } = useI18n();
  const { state, setCv, setStep, loadSample } = useAssistant();
  const [file, setFile] = useState<FileState>({ status: "idle" });
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const ready = cvStatus(state.cvText) === "ok";

  async function readFile(selected: File) {
    setFile({ status: "reading", name: selected.name });
    try {
      // The extractors (unpdf / fflate) load on demand; the file never leaves the browser.
      const { extractCvText } = await import("@/lib/cv/extract");
      const bytes = new Uint8Array(await selected.arrayBuffer());
      const { text } = await extractCvText({ name: selected.name, type: selected.type, bytes });
      setCv(text);
      setFile({ status: "read", name: selected.name, count: text.length });
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error ? String((error as { code: string }).code) : "corrupt";
      const key = (["unsupported_type", "too_large", "empty", "corrupt"].includes(code) ? code : "corrupt") as
        | "unsupported_type"
        | "too_large"
        | "empty"
        | "corrupt";
      setFile({ status: "error", message: t(`cv.error.${key}`) });
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-ink">{t("cv.title")}</h2>
          <p className="mt-1 text-sm text-ink-2">{t("cv.subtitle")}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => void loadSample("cv")} data-testid="sample-cv">
          <Wand2 aria-hidden className="size-4" />
          {t("cv.sample")}
        </Button>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const dropped = event.dataTransfer.files[0];
          if (dropped) void readFile(dropped);
        }}
        className={`flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
          dragging ? "border-accent bg-accent-soft" : "border-line-strong bg-sunken/60"
        }`}
      >
        <span className="grid size-11 place-items-center rounded-xl bg-surface text-accent shadow-sm ring-1 ring-line">
          {file.status === "reading" ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : <FileUp aria-hidden className="size-5" />}
        </span>
        <p className="font-medium text-ink">{t("cv.drop.title")}</p>
        <div className="flex items-center gap-3 text-sm text-ink-3">
          <span>{t("cv.drop.or")}</span>
          <label className="cursor-pointer rounded-lg border border-line-strong bg-surface px-3 py-1.5 font-medium text-ink shadow-sm hover:bg-hover has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--focus)]">
            {t("cv.drop.button")}
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT}
              className="sr-only"
              data-testid="cv-file"
              onChange={(event) => {
                const selected = event.target.files?.[0];
                if (selected) void readFile(selected);
              }}
            />
          </label>
        </div>
        <p className="text-xs text-ink-3">{t("cv.drop.hint")}</p>
        <p role="status" aria-live="polite" className="min-h-5 text-sm">
          {file.status === "reading" ? <span className="text-ink-2">{t("cv.reading", { name: file.name })}</span> : null}
          {file.status === "read" ? (
            <span className="font-medium text-good-ink">{t("cv.read", { name: file.name, count: formatNumber(locale, file.count) })}</span>
          ) : null}
          {file.status === "error" ? <span className="font-medium text-bad-ink">{file.message}</span> : null}
        </p>
      </div>

      <DocumentField
        id="cv-text"
        label={t("cv.text.label")}
        placeholder={t("cv.text.placeholder")}
        value={state.cvText}
        onChange={setCv}
        min={CV_MIN_CHARS}
        max={CV_MAX_CHARS}
      />

      <div className="flex justify-end">
        <Button onClick={() => setStep("job")} disabled={!ready} data-testid="cv-next">
          {t("action.next")}
          <ArrowRight aria-hidden className="size-4" />
        </Button>
      </div>
    </div>
  );
}
