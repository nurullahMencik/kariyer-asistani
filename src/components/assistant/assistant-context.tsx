"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useReducer, useRef } from "react";
import type { DemoBundle } from "@/data/demo";
import type { EngineMeta, EngineResult } from "@/lib/engine/analyze";
import type { ModelProgress } from "@/lib/engine/embedder";
import type { LetterContext } from "@/lib/engine/letter";
import type { Analysis, Locale } from "@/lib/engine/schemas";
import { useI18n } from "@/lib/i18n/provider";
import { readStorage, writeStorage } from "@/lib/preferences";

// ---------------------------------------------------------------------------- state

export type Step = "cv" | "job" | "results";

export interface ResultData {
  analysis: Analysis;
  letter: LetterContext;
  meta: EngineMeta;
  /** Interface language the result was written in. */
  locale: Locale;
  /** True when the sample CV and posting were analysed. */
  sample: boolean;
}

export type AnalysisState =
  | { status: "idle" }
  | { status: "running" }
  | { status: "done"; result: ResultData }
  | { status: "error" };

export type ModelStatus = "idle" | "loading" | "ready" | "failed";

interface State {
  step: Step;
  cvText: string;
  jobText: string;
  /** Locale of the sample texts currently in the fields (if they came from the demo). */
  sampleLocale: { cv: Locale | null; job: Locale | null };
  analysis: AnalysisState;
  semantic: { enabled: boolean; status: ModelStatus; progress: ModelProgress | null; cached: boolean };
  /** Incremented when fresh results should take focus (the results view may still be loading). */
  resultsFocus: number;
}

type Action =
  | { type: "set-step"; step: Step }
  | { type: "set-cv"; text: string; sample?: Locale | null }
  | { type: "set-job"; text: string; sample?: Locale | null }
  | { type: "analysis"; state: AnalysisState }
  | { type: "semantic"; patch: Partial<State["semantic"]> }
  | { type: "focus-results" };

function initialState(): State {
  return {
    step: "cv",
    cvText: "",
    jobText: "",
    sampleLocale: { cv: null, job: null },
    analysis: { status: "idle" },
    semantic: { enabled: false, status: "idle", progress: null, cached: false },
    resultsFocus: 0,
  };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "set-step":
      return { ...state, step: action.step };
    case "set-cv":
      return { ...state, cvText: action.text, sampleLocale: { ...state.sampleLocale, cv: action.sample ?? null } };
    case "set-job":
      return { ...state, jobText: action.text, sampleLocale: { ...state.sampleLocale, job: action.sample ?? null } };
    case "analysis":
      return { ...state, analysis: action.state };
    case "semantic":
      return { ...state, semantic: { ...state.semantic, ...action.patch } };
    case "focus-results":
      return { ...state, resultsFocus: state.resultsFocus + 1 };
  }
}

// ---------------------------------------------------------------------------- semantic preference

const SEMANTIC_STORAGE_KEY = "ka-semantic";

/** Desktop: on. Phones, coarse pointers and data-saver mode: off (the model is ~135 MB). */
function defaultSemantic(): boolean {
  const stored = readStorage("local", SEMANTIC_STORAGE_KEY);
  if (stored === "on") return true;
  if (stored === "off") return false;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return false;
  return !(window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768);
}

// ---------------------------------------------------------------------------- context

interface AssistantValue {
  state: State;
  setStep: (step: Step) => void;
  setCv: (text: string) => void;
  setJob: (text: string) => void;
  loadSample: (field: "cv" | "job") => Promise<void>;
  showDemo: () => Promise<void>;
  analyze: () => void;
  newAnalysis: () => void;
  setSemantic: (enabled: boolean) => void;
}

const AssistantContext = createContext<AssistantValue | null>(null);

export const WORKSPACE_ID = "workspace";
export const RESULTS_HEADING_ID = "results-heading";

function scrollToWorkspace() {
  requestAnimationFrame(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(WORKSPACE_ID)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  });
}

export function AssistantProvider({ children }: { children: React.ReactNode }) {
  const { locale } = useI18n();
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  // Async actions read the latest committed state through this ref.
  const stateRef = useRef(state);
  useLayoutEffect(() => {
    stateRef.current = state;
  }, [state]);

  const demoCache = useRef(new Map<Locale, DemoBundle>());
  const lastRun = useRef<{ sample: boolean } | null>(null);

  useEffect(() => {
    dispatch({ type: "semantic", patch: { enabled: defaultSemantic() } });
    void import("@/lib/engine/client").then(async ({ isModelCached }) => {
      if (await isModelCached()) dispatch({ type: "semantic", patch: { cached: true } });
    });
  }, []);

  const getDemo = useCallback(async (target: Locale) => {
    const cached = demoCache.current.get(target);
    if (cached) return cached;
    const { loadDemo } = await import("@/data/demo");
    const bundle = await loadDemo(target);
    demoCache.current.set(target, bundle);
    return bundle;
  }, []);

  /** Runs the engine in its worker on the current texts. */
  const run = useCallback(
    async (options: { sample: boolean; focus: boolean; quiet?: boolean; semantic?: boolean; texts?: { cvText: string; jobText: string } }) => {
      const { semantic } = stateRef.current;
      // Texts are passed in when they were just set (the reducer may not have committed yet).
      const { cvText, jobText } = options.texts ?? stateRef.current;
      const useSemantic = options.semantic ?? semantic.enabled;
      const runLocale = locale;
      lastRun.current = { sample: options.sample };
      if (!options.quiet) dispatch({ type: "analysis", state: { status: "running" } });
      if (useSemantic && semantic.status !== "ready") dispatch({ type: "semantic", patch: { status: "loading", progress: null } });
      const { runEngine } = await import("@/lib/engine/client");
      let focused = false;
      runEngine({ cvText, jobText, locale: runLocale }, { semantic: useSemantic }, {
        onResult: (result: EngineResult) => {
          dispatch({ type: "analysis", state: { status: "done", result: { ...result, locale: runLocale, sample: options.sample } } });
          if (result.meta.mode === "semantic") dispatch({ type: "semantic", patch: { status: "ready", progress: null, cached: true } });
          if (options.focus && !focused) {
            focused = true;
            dispatch({ type: "focus-results" });
          }
        },
        onModelProgress: (progress) => dispatch({ type: "semantic", patch: { status: "loading", progress } }),
        onModelFailed: () => dispatch({ type: "semantic", patch: { status: "failed", progress: null } }),
        onError: () => dispatch({ type: "analysis", state: { status: "error" } }),
      });
    },
    [locale],
  );

  // A new interface language rewrites the result in that language (the engine is instant);
  // untouched sample texts follow the language too.
  useEffect(() => {
    const current = stateRef.current;
    if (current.analysis.status !== "done" || current.analysis.result.locale === locale) return;
    let cancelled = false;
    void (async () => {
      const texts = { cvText: current.cvText, jobText: current.jobText };
      for (const field of ["cv", "job"] as const) {
        const from = current.sampleLocale[field];
        if (from === null || from === locale) continue;
        const previous = await getDemo(from);
        const next = await getDemo(locale);
        const unchanged = field === "cv" ? current.cvText === previous.cvText : current.jobText === previous.jobText;
        if (unchanged && !cancelled) {
          if (field === "cv") texts.cvText = next.cvText;
          else texts.jobText = next.jobText;
          dispatch({ type: field === "cv" ? "set-cv" : "set-job", text: field === "cv" ? next.cvText : next.jobText, sample: locale });
        }
      }
      if (!cancelled) await run({ sample: lastRun.current?.sample ?? false, focus: false, quiet: true, texts });
    })();
    return () => {
      cancelled = true;
    };
  }, [locale, getDemo, run]);

  const setStep = useCallback((step: Step) => dispatch({ type: "set-step", step }), []);
  const setCv = useCallback((text: string) => dispatch({ type: "set-cv", text }), []);
  const setJob = useCallback((text: string) => dispatch({ type: "set-job", text }), []);

  const loadSample = useCallback(
    async (field: "cv" | "job") => {
      const bundle = await getDemo(locale);
      if (field === "cv") dispatch({ type: "set-cv", text: bundle.cvText, sample: locale });
      else dispatch({ type: "set-job", text: bundle.jobText, sample: locale });
    },
    [getDemo, locale],
  );

  const showDemo = useCallback(async () => {
    const bundle = await getDemo(locale);
    dispatch({ type: "set-cv", text: bundle.cvText, sample: locale });
    dispatch({ type: "set-job", text: bundle.jobText, sample: locale });
    dispatch({ type: "set-step", step: "results" });
    scrollToWorkspace();
    await run({ sample: true, focus: true, texts: { cvText: bundle.cvText, jobText: bundle.jobText } });
  }, [getDemo, locale, run]);

  const analyze = useCallback(() => {
    const { sampleLocale } = stateRef.current;
    dispatch({ type: "set-step", step: "results" });
    scrollToWorkspace();
    void run({ sample: sampleLocale.cv !== null && sampleLocale.job !== null, focus: true });
  }, [run]);

  const newAnalysis = useCallback(() => {
    void import("@/lib/engine/client").then(({ cancelEngine }) => cancelEngine({ terminate: false }));
    dispatch({ type: "analysis", state: { status: "idle" } });
    dispatch({ type: "set-step", step: "cv" });
    scrollToWorkspace();
  }, []);

  const setSemantic = useCallback(
    (enabled: boolean) => {
      writeStorage("local", SEMANTIC_STORAGE_KEY, enabled ? "on" : "off");
      const current = stateRef.current;
      dispatch({ type: "semantic", patch: { enabled } });
      if (!enabled && current.semantic.status === "loading") {
        // Stop the download: terminating the worker aborts its requests.
        void import("@/lib/engine/client").then(({ cancelEngine }) => cancelEngine({ terminate: true }));
        dispatch({ type: "semantic", patch: { status: "idle", progress: null } });
      }
      // Results on screen follow the mode right away.
      if (current.analysis.status === "done") {
        void run({ sample: lastRun.current?.sample ?? false, focus: false, quiet: true, semantic: enabled });
      }
    },
    [run],
  );

  const value = useMemo<AssistantValue>(
    () => ({ state, setStep, setCv, setJob, loadSample, showDemo, analyze, newAnalysis, setSemantic }),
    [state, setStep, setCv, setJob, loadSample, showDemo, analyze, newAnalysis, setSemantic],
  );

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>;
}

export function useAssistant(): AssistantValue {
  const value = useContext(AssistantContext);
  if (!value) throw new Error("useAssistant must be used inside <AssistantProvider>");
  return value;
}
