// Main-thread side of the engine: one Web Worker, request ids so stale answers are ignored,
// and an in-thread fallback for environments without workers.
import type { EngineResult } from "./analyze";
import type { ModelProgress } from "./embedder";
import { MODEL_CACHE_NAME, MODEL_FILE_URL } from "./model";
import type { AnalyzeInput } from "./schemas";
import type { WorkerRequest, WorkerResponse } from "./engine.worker";

export interface RunHandlers {
  onResult: (result: EngineResult, final: boolean) => void;
  onModelProgress?: (progress: ModelProgress) => void;
  /** The semantic model could not be used; the keyword result already delivered stays final. */
  onModelFailed?: (message: string) => void;
  onError: (message: string) => void;
}

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

let worker: Worker | null = null;
let nextId = 1;
let active: { id: number; handlers: RunHandlers } | null = null;

function getWorker(): Worker | null {
  if (typeof Worker === "undefined") return null;
  if (!worker) {
    worker = new Worker(new URL("./engine.worker.ts", import.meta.url), { type: "module" });
    worker.addEventListener("message", (event: MessageEvent<WorkerResponse>) => {
      const message = event.data;
      if (!active || message.id !== active.id) return;
      const { handlers } = active;
      if (message.type === "result") handlers.onResult(message.result, message.final);
      else if (message.type === "model-progress") handlers.onModelProgress?.(message.progress);
      else if (message.type === "model-failed") handlers.onModelFailed?.(message.message);
      else handlers.onError(message.message);
    });
    worker.addEventListener("error", (event) => {
      active?.handlers.onError(event.message || "worker error");
    });
  }
  return worker;
}

function today() {
  const date = new Date();
  return { year: date.getFullYear(), month: date.getMonth() + 1 };
}

/** Starts an analysis; a newer call supersedes an older one. */
export function runEngine(input: AnalyzeInput, options: { semantic: boolean }, handlers: RunHandlers): void {
  const id = nextId++;
  active = { id, handlers };
  const target = getWorker();
  const request: WorkerRequest = {
    type: "analyze",
    id,
    input,
    semantic: options.semantic,
    now: today(),
    ortBase: `${location.origin}${BASE_PATH}/ort/`,
  };
  if (target) {
    target.postMessage(request);
    return;
  }
  // No Web Worker support: run the keyword analysis on the main thread.
  void import("./analyze")
    .then(({ analyze }) => analyze(input, { now: request.now }))
    .then((result) => active?.id === id && handlers.onResult(result, true))
    .catch((error: unknown) => active?.id === id && handlers.onError(String(error)));
}

/** Stops listening to the current run and, if a model download is in flight, aborts it. */
export function cancelEngine(options: { terminate: boolean }): void {
  active = null;
  if (options.terminate && worker) {
    worker.terminate();
    worker = null;
  }
}

/** True when the model file is already in Cache Storage (no download needed). */
export async function isModelCached(): Promise<boolean> {
  try {
    if (typeof caches === "undefined") return false;
    const cache = await caches.open(MODEL_CACHE_NAME);
    return Boolean(await cache.match(MODEL_FILE_URL));
  } catch {
    return false;
  }
}
