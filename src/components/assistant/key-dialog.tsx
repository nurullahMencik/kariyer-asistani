"use client";

import { Eye, EyeOff, ExternalLink, KeyRound, Lock, Trash2, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { MODELS, estimateCostUsd, modelInfo, type ModelId } from "@/lib/ai/models";
import { useApiKey } from "@/lib/api-key";
import { formatUsd } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/provider";
import { useAssistant } from "./assistant-context";

// Rough token profile of one request with a typical CV and posting, used for the estimate.
const TYPICAL = {
  analysis: { inputTokens: 9_000, outputTokens: 9_000, cacheReadTokens: 0, cacheWriteTokens: 0 },
  letter: { inputTokens: 7_000, outputTokens: 1_500, cacheReadTokens: 0, cacheWriteTokens: 0 },
};

// Only the shape is checked here (the full Zod schema lives in the lazily loaded AI chunk).
const KEY_SHAPE = /^sk-ant-[A-Za-z0-9_-]{20,}$/;

export function KeyDialog() {
  const { t, locale } = useI18n();
  const { state, closeKeyDialog } = useAssistant();
  const { apiKey, model, setApiKey, setModel } = useApiKey();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(apiKey ?? "");
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const inputId = useId();
  const hintId = useId();
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    const opener = document.activeElement as HTMLElement | null;
    return () => opener?.focus?.();
  }, []);

  function save(event: React.FormEvent) {
    event.preventDefault();
    const value = draft.trim();
    if (!KEY_SHAPE.test(value)) {
      setMessage({ tone: "bad", text: t("key.invalid_format") });
      return;
    }
    setApiKey(value);
    setMessage({ tone: "good", text: t("key.saved") });
    closeKeyDialog();
  }

  function forget() {
    setApiKey(null);
    setDraft("");
    setMessage({ tone: "good", text: t("key.forgotten") });
  }

  const info = modelInfo(model);
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={closeKeyDialog}
      onClick={(event) => {
        if (event.target === dialogRef.current) dialogRef.current?.close();
      }}
      className="m-auto w-[min(36rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-0 text-ink shadow-[var(--shadow-lift)]"
      data-testid="key-dialog"
    >
      <form onSubmit={save} className="flex max-h-[calc(100dvh-2rem)] flex-col gap-5 overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="flex items-center gap-2 text-lg font-semibold">
            <KeyRound aria-hidden className="size-5 text-accent" />
            {t("key.title")}
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label={t("action.close")}
            className="grid size-8 place-items-center rounded-lg text-ink-2 hover:bg-hover hover:text-ink"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>

        {state.keyDialog.reason === "needed" ? (
          <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm font-medium text-accent-ink">{t("key.needed")}</p>
        ) : null}
        <p className="text-sm leading-relaxed text-ink-2">{t("key.intro")}</p>

        <div className="flex flex-col gap-2">
          <label htmlFor={inputId} className="text-sm font-medium">
            {t("key.label")}
          </label>
          <div className="flex gap-2">
            <input
              id={inputId}
              type={visible ? "text" : "password"}
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                setMessage(null);
              }}
              placeholder="sk-ant-…"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-describedby={hintId}
              aria-invalid={message?.tone === "bad" || undefined}
              data-testid="key-input"
              className="h-10 min-w-0 flex-1 rounded-lg border border-line-strong bg-surface px-3 font-mono text-sm focus:border-accent focus:ring-2 focus:ring-accent/25 focus:outline-none"
            />
            <Button variant="secondary" onClick={() => setVisible((value) => !value)} aria-label={visible ? t("key.hide") : t("key.show")}>
              {visible ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
            </Button>
          </div>
          <p id={hintId} role="status" aria-live="polite" className={`min-h-5 text-sm ${message?.tone === "bad" ? "text-bad-ink" : "text-good-ink"}`}>
            {message?.text ?? ""}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor={`${inputId}-model`} className="text-sm font-medium">
            {t("key.model")}
          </label>
          <select
            id={`${inputId}-model`}
            value={model}
            onChange={(event) => setModel(event.target.value as ModelId)}
            data-testid="model-select"
            className="h-10 rounded-lg border border-line-strong bg-surface px-3 text-sm focus:border-accent focus:ring-2 focus:ring-accent/25 focus:outline-none"
          >
            {MODELS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-ink-3">
            {t("key.modelPrice", { input: formatUsd(locale, info.inputPerMTok), output: formatUsd(locale, info.outputPerMTok) })} ·{" "}
            {t("key.estimate", {
              analysis: formatUsd(locale, estimateCostUsd(model, TYPICAL.analysis)),
              letter: formatUsd(locale, estimateCostUsd(model, TYPICAL.letter)),
            })}
          </p>
        </div>

        <div className="rounded-xl border border-line bg-sunken/60 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Lock aria-hidden className="size-4 text-good" />
            {t("key.privacy.title")}
          </p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-2">
            <li>{t("key.privacy.1")}</li>
            <li>{t("key.privacy.2")}</li>
            <li>{t("key.privacy.3")}</li>
          </ul>
          <a
            href="https://platform.claude.com/settings/keys"
            target="_blank"
            rel="noreferrer noopener"
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-accent-ink underline underline-offset-4"
          >
            {t("key.console")}
            <ExternalLink aria-hidden className="size-3.5" />
          </a>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
          {apiKey ? (
            <Button variant="danger" onClick={forget} data-testid="key-forget">
              <Trash2 aria-hidden className="size-4" />
              {t("key.forget")}
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit" data-testid="key-save">
            {t("key.save")}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
