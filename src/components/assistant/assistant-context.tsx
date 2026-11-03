"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useReducer, useRef } from "react";
import type { DemoBundle } from "@/data/demo";
import type { AiErrorCode } from "@/lib/ai/errors";
import { estimateCostUsd, type ModelId, type TokenUsage } from "@/lib/ai/models";
import type { AnalysisProgress } from "@/lib/ai/progress";
import type { Analysis, CoverLetterOptions, Locale } from "@/lib/ai/schemas";
import { useApiKey } from "@/lib/api-key";
import { useI18n } from "@/lib/i18n/provider";

// ---------------------------------------------------------------------------- state

export type Step = "cv" | "job" | "results";

export interface UiError {
  code: AiErrorCode;
  retryAfterSeconds?: number | undefined;
  requestId?: string | undefined;
}

export interface LiveMeta {
  model: ModelId;
  servedModel: string;
  usage: TokenUsage;
  costUsd: number;
}

export interface ResultData {
  source: "demo" | "live";
  analysis: Analysis;
  /** Language of the generated content. */
  locale: Locale;
  live?: LiveMeta | undefined;
}

export type AnalysisState =
  | { status: "idle" }
  | { status: "running"; progress: AnalysisProgress; startedAt: number }
  | { status: "done"; result: ResultData }
  | { status: "error"; error: UiError };

export type LetterStatus = "empty" | "thinking" | "writing" | "done" | "stopped" | "error";

export interface LetterState {
  text: string;
  status: LetterStatus;
  source: "demo" | "live" | "edited";
  options: CoverLetterOptions;
  truncated: boolean;
  error?: UiError | undefined;
  live?: LiveMeta | undefined;
}

interface State {
  step: Step;
  cvText: string;
  jobText: string;
  /** Locale of the sample texts currently in the fields (if they were loaded from the demo). */
  sampleLocale: { cv: Locale | null; job: Locale | null };
  analysis: AnalysisState;
  letter: LetterState;
  keyDialog: { open: boolean; reason: "manual" | "needed" };
  /** Incremented when fresh results should take focus (the results view may still be loading). */
  resultsFocus: number;
}

type Action =
  | { type: "set-step"; step: Step }
  | { type: "set-cv"; text: string; sample?: Locale | null }
  | { type: "set-job"; text: string; sample?: Locale | null }
  | { type: "analysis"; state: AnalysisState }
  | { type: "progress"; progress: AnalysisProgress }
  | { type: "letter"; patch: Partial<LetterState> }
  | { type: "letter-append"; text: string }
  | { type: "key-dialog"; open: boolean; reason?: "manual" | "needed" }
  | { type: "focus-results" };

const defaultOptions = (locale: Locale): CoverLetterOptions => ({ tone: "formal", length: "medium", language: locale });

function initialState(locale: Locale): State {
  return {
    step: "cv",
    cvText: "",
    jobText: "",
    sampleLocale: { cv: null, job: null },
    analysis: { status: "idle" },
    letter: { text: "", status: "empty", source: "live", options: defaultOptions(locale), truncated: false },
    keyDialog: { open: false, reason: "manual" },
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
    case "progress":
      return state.analysis.status === "running" ? { ...state, analysis: { ...state.analysis, progress: action.progress } } : state;
    case "letter":
      return { ...state, letter: { ...state.letter, ...action.patch } };
    case "letter-append":
      return { ...state, letter: { ...state.letter, text: state.letter.text + action.text } };
    case "key-dialog":
      return { ...state, keyDialog: { open: action.open, reason: action.reason ?? state.keyDialog.reason } };
    case "focus-results":
      return { ...state, resultsFocus: state.resultsFocus + 1 };
  }
}

// ---------------------------------------------------------------------------- context

interface AssistantValue {
  state: State;
  apiKey: string | null;
  model: ModelId;
  setStep: (step: Step) => void;
  setCv: (text: string) => void;
  setJob: (text: string) => void;
  loadSample: (field: "cv" | "job") => Promise<void>;
  showDemo: () => Promise<void>;
  analyze: () => Promise<void>;
  cancelAnalysis: () => void;
  newAnalysis: () => void;
  setLetterOptions: (patch: Partial<CoverLetterOptions>) => void;
  setLetterText: (text: string) => void;
  generateLetter: () => Promise<void>;
  stopLetter: () => void;
  openKeyDialog: (reason?: "manual" | "needed") => void;
  closeKeyDialog: () => void;
}

const AssistantContext = createContext<AssistantValue | null>(null);

export const WORKSPACE_ID = "workspace";
export const RESULTS_HEADING_ID = "results-heading";

function toUiError(error: unknown): UiError {
  if (error && typeof error === "object" && "code" in error) {
    const { code, retryAfterSeconds, requestId } = error as { code: AiErrorCode; retryAfterSeconds?: number; requestId?: string };
    return { code, retryAfterSeconds, requestId };
  }
  // A failed chunk download (offline) also lands here.
  return { code: error instanceof TypeError ? "network" : "unknown" };
}

function scrollToWorkspace() {
  requestAnimationFrame(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(WORKSPACE_ID)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  });
}

export function AssistantProvider({ children }: { children: React.ReactNode }) {
  const { locale } = useI18n();
  const { apiKey, model } = useApiKey();
  const [state, dispatch] = useReducer(reducer, locale, initialState);
  // Async actions read the latest committed state through this ref.
  const stateRef = useRef(state);
  useLayoutEffect(() => {
    stateRef.current = state;
  }, [state]);

  const demoCache = useRef(new Map<Locale, DemoBundle>());
  const analysisAbort = useRef<AbortController | null>(null);
  const letterAbort = useRef<AbortController | null>(null);

  const getDemo = useCallback(async (target: Locale) => {
    const cached = demoCache.current.get(target);
    if (cached) return cached;
    const { loadDemo } = await import("@/data/demo");
    const bundle = await loadDemo(target);
    demoCache.current.set(target, bundle);
    return bundle;
  }, []);

  // When the interface language changes, demo content follows it (live results do not:
  // they are generated text in the language they were requested in).
  useEffect(() => {
    let cancelled = false;
    const current = stateRef.current;
    const needsDemo =
      (current.analysis.status === "done" && current.analysis.result.source === "demo" && current.analysis.result.locale !== locale) ||
      (current.letter.source === "demo" && current.letter.options.language !== locale) ||
      (current.sampleLocale.cv !== null && current.sampleLocale.cv !== locale) ||
      (current.sampleLocale.job !== null && current.sampleLocale.job !== locale);
    if (!needsDemo) return;

    void getDemo(locale).then(async (bundle) => {
      if (cancelled) return;
      const latest = stateRef.current;
      const swapField = async (field: "cv" | "job") => {
        const from = latest.sampleLocale[field];
        if (from === null || from === locale) return;
        const previous = await getDemo(from);
        const unchanged = field === "cv" ? latest.cvText === previous.cvText : latest.jobText === previous.jobText;
        if (unchanged && !cancelled) {
          dispatch({ type: field === "cv" ? "set-cv" : "set-job", text: field === "cv" ? bundle.cvText : bundle.jobText, sample: locale });
        }
      };
      await Promise.all([swapField("cv"), swapField("job")]);
      if (cancelled) return;
      if (latest.analysis.status === "done" && latest.analysis.result.source === "demo") {
        dispatch({ type: "analysis", state: { status: "done", result: { source: "demo", analysis: bundle.analysis, locale } } });
      }
      if (latest.letter.source === "demo") {
        dispatch({
          type: "letter",
          patch: { text: bundle.letters[latest.letter.options.tone], options: { ...latest.letter.options, language: locale } },
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [locale, getDemo]);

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
    analysisAbort.current?.abort();
    letterAbort.current?.abort();
    const bundle = await getDemo(locale);
    dispatch({ type: "set-cv", text: bundle.cvText, sample: locale });
    dispatch({ type: "set-job", text: bundle.jobText, sample: locale });
    dispatch({ type: "analysis", state: { status: "done", result: { source: "demo", analysis: bundle.analysis, locale } } });
    dispatch({
      type: "letter",
      patch: {
        text: bundle.letters.formal,
        status: "done",
        source: "demo",
        options: defaultOptions(locale),
        truncated: false,
        error: undefined,
        live: undefined,
      },
    });
    dispatch({ type: "set-step", step: "results" });
    dispatch({ type: "focus-results" });
    scrollToWorkspace();
  }, [getDemo, locale]);

  const openKeyDialog = useCallback((reason: "manual" | "needed" = "manual") => dispatch({ type: "key-dialog", open: true, reason }), []);
  const closeKeyDialog = useCallback(() => dispatch({ type: "key-dialog", open: false }), []);

  const analyze = useCallback(async () => {
    if (!apiKey) {
      openKeyDialog("needed");
      return;
    }
    analysisAbort.current?.abort();
    const controller = new AbortController();
    analysisAbort.current = controller;
    const { cvText, jobText } = stateRef.current;
    const requestLocale = locale;

    dispatch({ type: "set-step", step: "results" });
    dispatch({
      type: "analysis",
      state: { status: "running", startedAt: Date.now(), progress: { stage: "connecting", questions: 0, percent: 2 } },
    });
    scrollToWorkspace();

    try {
      const [{ createClaudeClient }, { runAnalysis }] = await Promise.all([import("@/lib/ai/client"), import("@/lib/ai/analyze")]);
      const result = await runAnalysis({
        client: createClaudeClient(apiKey),
        input: { cvText, jobText, locale: requestLocale },
        model,
        signal: controller.signal,
        onProgress: (progress) => dispatch({ type: "progress", progress }),
      });
      if (controller.signal.aborted) return;
      dispatch({
        type: "analysis",
        state: {
          status: "done",
          result: {
            source: "live",
            analysis: result.analysis,
            locale: requestLocale,
            live: { model, servedModel: result.servedModel, usage: result.usage, costUsd: estimateCostUsd(model, result.usage) },
          },
        },
      });
      dispatch({
        type: "letter",
        patch: { text: "", status: "empty", source: "live", options: defaultOptions(requestLocale), truncated: false, error: undefined, live: undefined },
      });
      dispatch({ type: "focus-results" });
      scrollToWorkspace();
    } catch (error) {
      const uiError = toUiError(error);
      if (uiError.code === "aborted") return;
      dispatch({ type: "analysis", state: { status: "error", error: uiError } });
    } finally {
      if (analysisAbort.current === controller) analysisAbort.current = null;
    }
  }, [apiKey, locale, model, openKeyDialog]);

  const cancelAnalysis = useCallback(() => {
    analysisAbort.current?.abort();
    analysisAbort.current = null;
    dispatch({ type: "analysis", state: { status: "idle" } });
    dispatch({ type: "set-step", step: "job" });
  }, []);

  const newAnalysis = useCallback(() => {
    analysisAbort.current?.abort();
    letterAbort.current?.abort();
    dispatch({ type: "analysis", state: { status: "idle" } });
    dispatch({
      type: "letter",
      patch: { text: "", status: "empty", source: "live", options: defaultOptions(locale), truncated: false, error: undefined, live: undefined },
    });
    dispatch({ type: "set-step", step: "cv" });
    scrollToWorkspace();
  }, [locale]);

  const setLetterOptions = useCallback(
    (patch: Partial<CoverLetterOptions>) => dispatch({ type: "letter", patch: { options: { ...stateRef.current.letter.options, ...patch } } }),
    [],
  );
  const setLetterText = useCallback((text: string) => dispatch({ type: "letter", patch: { text, source: "edited" } }), []);

  const stopLetter = useCallback(() => {
    letterAbort.current?.abort();
    letterAbort.current = null;
  }, []);

  const generateLetter = useCallback(async () => {
    const current = stateRef.current;
    const result = current.analysis.status === "done" ? current.analysis.result : null;
    const { options } = current.letter;

    if (!apiKey) {
      // Demo mode: show the prepared letter for the chosen tone and language instantly.
      if (result?.source === "demo") {
        const bundle = await getDemo(options.language);
        dispatch({
          type: "letter",
          patch: { text: bundle.letters[options.tone], status: "done", source: "demo", truncated: false, error: undefined, live: undefined },
        });
        return;
      }
      openKeyDialog("needed");
      return;
    }

    letterAbort.current?.abort();
    const controller = new AbortController();
    letterAbort.current = controller;
    dispatch({ type: "letter", patch: { text: "", status: "thinking", source: "live", truncated: false, error: undefined, live: undefined } });

    // Batch token deltas into one render per animation frame.
    let buffer = "";
    let frame = 0;
    const flush = () => {
      frame = 0;
      if (buffer) {
        dispatch({ type: "letter-append", text: buffer });
        buffer = "";
      }
    };

    try {
      const [{ createClaudeClient }, { streamCoverLetter }] = await Promise.all([
        import("@/lib/ai/client"),
        import("@/lib/ai/cover-letter"),
      ]);
      const highlights = result
        ? { strengths: result.analysis.strengths, matchedSkills: result.analysis.matchedSkills.map((skill) => skill.skill) }
        : undefined;
      const letter = await streamCoverLetter({
        client: createClaudeClient(apiKey),
        input: { cvText: current.cvText, jobText: current.jobText, options, highlights },
        model,
        signal: controller.signal,
        onWriting: () => dispatch({ type: "letter", patch: { status: "writing" } }),
        onReset: () => {
          buffer = "";
          dispatch({ type: "letter", patch: { text: "" } });
        },
        onText: (delta) => {
          buffer += delta;
          if (!frame) frame = requestAnimationFrame(flush);
        },
      });
      if (frame) cancelAnimationFrame(frame);
      dispatch({
        type: "letter",
        patch: {
          text: letter.text,
          status: "done",
          truncated: letter.truncated,
          live: { model, servedModel: letter.servedModel, usage: letter.usage, costUsd: estimateCostUsd(model, letter.usage) },
        },
      });
    } catch (error) {
      if (frame) cancelAnimationFrame(frame);
      flush();
      const uiError = toUiError(error);
      if (uiError.code === "aborted") {
        dispatch({ type: "letter", patch: { status: stateRef.current.letter.text ? "stopped" : "empty" } });
      } else {
        dispatch({ type: "letter", patch: { status: "error", error: uiError } });
      }
    } finally {
      if (letterAbort.current === controller) letterAbort.current = null;
    }
  }, [apiKey, getDemo, model, openKeyDialog]);

  useEffect(
    () => () => {
      analysisAbort.current?.abort();
      letterAbort.current?.abort();
    },
    [],
  );

  const value = useMemo<AssistantValue>(
    () => ({
      state,
      apiKey,
      model,
      setStep,
      setCv,
      setJob,
      loadSample,
      showDemo,
      analyze,
      cancelAnalysis,
      newAnalysis,
      setLetterOptions,
      setLetterText,
      generateLetter,
      stopLetter,
      openKeyDialog,
      closeKeyDialog,
    }),
    [state, apiKey, model, setStep, setCv, setJob, loadSample, showDemo, analyze, cancelAnalysis, newAnalysis, setLetterOptions, setLetterText, generateLetter, stopLetter, openKeyDialog, closeKeyDialog],
  );

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>;
}

export function useAssistant(): AssistantValue {
  const value = useContext(AssistantContext);
  if (!value) throw new Error("useAssistant must be used inside <AssistantProvider>");
  return value;
}
