"use client";

import { BriefcaseBusiness, KeyRound, Languages, Moon, Sun } from "lucide-react";
import { useAssistant } from "@/components/assistant/assistant-context";
import { useI18n } from "@/lib/i18n/provider";
import { useTheme } from "@/lib/theme";

export function Header() {
  const { t, locale, setLocale } = useI18n();
  const { theme, toggle } = useTheme();
  const { apiKey, openKeyDialog } = useAssistant();
  const status = apiKey ? t("key.button.active") : t("key.button.none");
  const nextLocale = locale === "tr" ? "en" : "tr";

  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-canvas/95 backdrop-blur supports-[backdrop-filter]:bg-canvas/90">
      <a
        href="#main"
        className="sr-only rounded-lg bg-accent px-4 py-2 text-on-accent focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
      >
        {t("app.skip")}
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <a href="#top" className="flex items-center gap-2.5 rounded-lg font-semibold text-ink" aria-label={t("app.name")}>
          <span className="grid size-9 place-items-center rounded-xl bg-accent text-on-accent shadow-sm">
            <BriefcaseBusiness aria-hidden className="size-5" />
          </span>
          <span className="text-[15px] tracking-tight">{t("app.name")}</span>
        </a>

        <nav aria-label={t("app.name")} className="ml-6 hidden md:block">
          <a href="#how" className="rounded-md px-2 py-1 text-sm font-medium text-ink-2 hover:text-ink">
            {t("nav.how")}
          </a>
        </nav>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => openKeyDialog("manual")}
            aria-label={t("key.button.aria", { status })}
            data-testid="key-button"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-sm font-medium text-ink-2 hover:bg-hover hover:text-ink"
          >
            <KeyRound aria-hidden className="size-4" />
            <span className="hidden items-center gap-1.5 sm:inline-flex">
              <span aria-hidden className={`size-2 rounded-full ${apiKey ? "bg-good" : "bg-line-strong"}`} />
              {status}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setLocale(nextLocale)}
            aria-label={t("lang.switchTo")}
            lang={nextLocale}
            data-testid="locale-toggle"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-ink-2 hover:bg-hover hover:text-ink"
          >
            <Languages aria-hidden className="size-4" />
            {nextLocale.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={toggle}
            aria-label={theme === "dark" ? t("theme.toLight") : t("theme.toDark")}
            data-testid="theme-toggle"
            className="grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-hover hover:text-ink"
          >
            {theme === "dark" ? <Sun aria-hidden className="size-[18px]" /> : <Moon aria-hidden className="size-[18px]" />}
          </button>
        </div>
      </div>
    </header>
  );
}
