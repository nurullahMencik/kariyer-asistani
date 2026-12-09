"use client";

import { ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="mt-20 border-t border-line bg-surface/60">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr] md:items-start">
        <p className="flex max-w-xl gap-3 text-sm leading-relaxed text-ink-2">
          <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-good" />
          <span>{t("footer.privacy")}</span>
        </p>
        <div className="flex flex-col gap-2 text-sm text-ink-2 md:items-end">
          <p className="font-medium text-ink">{t("footer.built")}</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            <a className="underline decoration-line-strong underline-offset-4 hover:text-ink" href="https://www.nurullahmencik.com.tr">
              {t("footer.portfolio")}
            </a>
            <a className="underline decoration-line-strong underline-offset-4 hover:text-ink" href="https://github.com/nurullahmencik/kariyer-asistani">
              {t("footer.source")}
            </a>
            <span>{t("footer.powered")}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
