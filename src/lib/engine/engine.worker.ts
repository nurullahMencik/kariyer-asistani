/// <reference lib="webworker" />
// Runs the analysis off the main thread. The keyword-based result is posted first (fast);
// when the semantic mode is on, the embedding model is loaded (once) and a refined result follows.
import { analyze, type EngineResult } from "./analyze";
import { createTransformersEmbedder, type ModelProgress } from "./embedder";
import type { MonthPoint } from "./experience";
import type { AnalyzeInput } from "./schemas";
import type { Embedder } from "./similarity";

export type WorkerRequest = { type: "analyze"; id: number; input: AnalyzeInput; semantic: boolean; now: MonthPoint; ortBase: string };

export type WorkerResponse =
  | { type: "result"; id: number; result: EngineResult; final: boolean }
  | { type: "model-progress"; id: number; progress: ModelProgress }
  | { type: "model-failed"; id: number; message: string }
  | { type: "error"; id: number; message: string };

declare const self: DedicatedWorkerGlobalScope;

let embedder: Promise<Embedder> | null = null;

function post(message: WorkerResponse) {
  self.postMessage(message);
}

self.addEventListener("message", (event: MessageEvent<WorkerRequest>) => {
  const request = event.data;
  if (request.type !== "analyze") return;
  void (async () => {
    try {
      const lexical = await analyze(request.input, { now: request.now });
      post({ type: "result", id: request.id, result: lexical, final: !request.semantic });
    } catch (error) {
      post({ type: "error", id: request.id, message: error instanceof Error ? error.message : String(error) });
      return;
    }
    if (!request.semantic) return;
    try {
      embedder ??= createTransformersEmbedder({
        ortBase: request.ortBase,
        onProgress: (progress) => post({ type: "model-progress", id: request.id, progress }),
      });
      const model = await embedder;
      const semantic = await analyze(request.input, { now: request.now, embedder: model });
      if (semantic.meta.fellBack) throw new Error("semantic ranking failed");
      post({ type: "result", id: request.id, result: semantic, final: true });
    } catch (error) {
      embedder = null;
      post({ type: "model-failed", id: request.id, message: error instanceof Error ? error.message : String(error) });
    }
  })();
});
