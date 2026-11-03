"use client";

import { useId } from "react";
import { formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/provider";
import { lengthStatus, normalizeText } from "@/lib/input";

/** Large textarea with a live character counter and a length message tied to it for screen readers. */
export function DocumentField({
  id,
  label,
  placeholder,
  value,
  onChange,
  min,
  max,
  rows = 14,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  min: number;
  max: number;
  rows?: number;
}) {
  const { t, locale } = useI18n();
  const hintId = useId();
  const length = normalizeText(value).length;
  const status = lengthStatus(normalizeText(value), min, max);
  const invalid = status === "too_long";

  let message = "";
  if (status === "too_short") message = t("length.too_short", { min: formatNumber(locale, min) });
  if (status === "too_long") message = t("length.too_long", { over: formatNumber(locale, length - max) });

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={rows}
        spellCheck={false}
        aria-invalid={invalid || undefined}
        aria-describedby={hintId}
        className={`w-full resize-y rounded-xl border bg-surface px-4 py-3 text-[15px] leading-relaxed text-ink shadow-[var(--shadow-card)] placeholder:text-ink-3 focus:border-accent focus:ring-2 focus:ring-accent/25 focus:outline-none ${
          invalid ? "border-bad" : "border-line-strong"
        }`}
      />
      <div id={hintId} className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className={invalid ? "font-medium text-bad-ink" : "text-ink-3"}>{message}</span>
        <span className={`tabular-nums ${invalid ? "font-medium text-bad-ink" : "text-ink-3"}`}>
          {t("length.counter", { count: formatNumber(locale, length), max: formatNumber(locale, max) })}
        </span>
      </div>
    </div>
  );
}
