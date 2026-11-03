"use client";

import { ArrowRight, CircleCheck, Cpu, FileText, KeyRound, MessagesSquare, ServerOff, Sparkles, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScoreRing } from "@/components/ui/score-ring";
import { useI18n } from "@/lib/i18n/provider";
import { WORKSPACE_ID, useAssistant } from "./assistant-context";

export function Hero() {
  const { t } = useI18n();
  const { showDemo, setStep } = useAssistant();

  function startOwn() {
    setStep("cv");
    document.getElementById(WORKSPACE_ID)?.scrollIntoView({ block: "start" });
    requestAnimationFrame(() => document.getElementById("cv-text")?.focus({ preventScroll: true }));
  }

  return (
    <section id="top" className="hero-glow relative overflow-hidden">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-14 pb-16 sm:px-6 md:pt-20 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:pb-24">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 px-3 py-1 text-xs font-medium text-ink-2 shadow-sm">
            <Sparkles aria-hidden className="size-3.5 text-accent" />
            {t("hero.badge")}
          </p>
          <h1 className="mt-5 text-4xl leading-[1.08] font-semibold tracking-tight text-balance text-ink sm:text-5xl lg:text-[3.15rem]">
            {t("hero.title")}
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-pretty text-ink-2">{t("hero.subtitle")}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={() => void showDemo()} data-testid="try-demo">
              <Sparkles aria-hidden className="size-[18px]" />
              {t("hero.cta.demo")}
            </Button>
            <Button size="lg" variant="secondary" onClick={startOwn}>
              {t("hero.cta.own")}
              <ArrowRight aria-hidden className="size-[18px]" />
            </Button>
          </div>
          <p className="mt-3 text-sm text-ink-3">{t("hero.demoNote")}</p>
          <ul className="mt-8 grid gap-2.5 text-sm text-ink-2 sm:grid-cols-3 sm:gap-4">
            <li className="flex items-center gap-2">
              <KeyRound aria-hidden className="size-4 shrink-0 text-good" />
              {t("hero.trust.key")}
            </li>
            <li className="flex items-center gap-2">
              <Cpu aria-hidden className="size-4 shrink-0 text-good" />
              {t("hero.trust.device")}
            </li>
            <li className="flex items-center gap-2">
              <ServerOff aria-hidden className="size-4 shrink-0 text-good" />
              {t("hero.trust.server")}
            </li>
          </ul>
        </div>

        <figure aria-label={t("hero.preview.label")} className="relative mx-auto w-full max-w-md">
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-lift)]">
            <div className="flex items-center gap-5">
              <ScoreRing score={76} size={112} stroke={10} numberClass="text-4xl" label={`${t("score.label")} 76/100`} />
              <div className="min-w-0">
                <p className="text-xs font-medium tracking-wide text-ink-3 uppercase">{t("score.label")}</p>
                <p className="mt-1 text-lg font-semibold text-ink">{t("score.band.strong")}</p>
                <p className="mt-0.5 truncate text-sm text-ink-2">{t("hero.preview.role")}</p>
              </div>
            </div>
            <div className="mt-6 space-y-3">
              {[
                ["breakdown.technical", 70],
                ["breakdown.experience", 76],
                ["breakdown.education", 100],
              ].map(([key, value]) => (
                <div key={key as string} className="grid grid-cols-[7.5rem_1fr_2rem] items-center gap-3 text-sm">
                  <span className="truncate text-ink-2">{t(key as "breakdown.technical")}</span>
                  <span className={`h-2 rounded-full ${(value as number) >= 75 ? "bg-good-track" : "bg-warn-track"}`}>
                    <span className={`block h-2 rounded-full ${(value as number) >= 75 ? "bg-good" : "bg-warn"}`} style={{ width: `${value as number}%` }} />
                  </span>
                  <span className="text-right font-medium text-ink tabular-nums">{value as number}</span>
                </div>
              ))}
            </div>
            <ul className="mt-6 grid gap-2 text-sm">
              <li className="flex items-center gap-2 rounded-lg bg-warn-soft px-3 py-2 text-warn-ink">
                <TriangleAlert aria-hidden className="size-4 shrink-0" />
                {t("hero.preview.missing")}
              </li>
              <li className="flex items-center gap-2 rounded-lg bg-sunken px-3 py-2 text-ink-2">
                <FileText aria-hidden className="size-4 shrink-0 text-accent" />
                {t("hero.preview.letter")}
                <CircleCheck aria-hidden className="ml-auto size-4 text-good" />
              </li>
              <li className="flex items-center gap-2 rounded-lg bg-sunken px-3 py-2 text-ink-2">
                <MessagesSquare aria-hidden className="size-4 shrink-0 text-accent" />
                {t("hero.preview.questions")}
                <CircleCheck aria-hidden className="ml-auto size-4 text-good" />
              </li>
            </ul>
          </div>
        </figure>
      </div>
    </section>
  );
}
