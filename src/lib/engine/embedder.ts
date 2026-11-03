import { MODEL_ID, MODEL_LABEL } from "./model";
import type { Embedder } from "./similarity";

export interface ModelProgress {
  loaded: number;
  total: number;
}

const BATCH = 16;
// A batch that takes longer than this means the device is too slow; the caller falls back.
const BATCH_TIMEOUT_MS = 60_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("embedding timed out")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}

function ortRuntimeFiles(ortBase: string): { mjs: string; wasm: string } {
  // Same choice Transformers.js makes: the asyncify build, except on Safari before 26 without WebGPU.
  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
  const safari = /Safari\//.test(ua) && !/(Chrome|Chromium|Edg|CriOS|FxiOS)\//.test(ua);
  const safariVersion = Number(/Version\/(\d+)/.exec(ua)?.[1] ?? 0);
  const hasWebGpu = typeof navigator !== "undefined" && "gpu" in navigator;
  const suffix = safari && safariVersion > 0 && safariVersion < 26 && !hasWebGpu ? "" : ".asyncify";
  return { mjs: `${ortBase}ort-wasm-simd-threaded${suffix}.mjs`, wasm: `${ortBase}ort-wasm-simd-threaded${suffix}.wasm` };
}

/**
 * Loads multilingual-e5-small with Transformers.js (ONNX Runtime Web, WASM backend). The model
 * is fetched once from the Hugging Face CDN and kept in the browser's Cache Storage; the ONNX
 * Runtime files are served by this site (`/ort/`), so nothing else is contacted.
 */
export async function createTransformersEmbedder(options: {
  ortBase: string;
  onProgress?: (progress: ModelProgress) => void;
}): Promise<Embedder> {
  const transformers = await import("@huggingface/transformers");
  const { env, pipeline } = transformers;
  env.allowLocalModels = false;
  env.useBrowserCache = true;
  if (env.backends.onnx.wasm) env.backends.onnx.wasm.wasmPaths = ortRuntimeFiles(options.ortBase);

  const extractor = await pipeline("feature-extraction", MODEL_ID, {
    dtype: "q8",
    device: "wasm",
    progress_callback: (info) => {
      if (info.status === "progress_total") options.onProgress?.({ loaded: info.loaded, total: info.total });
    },
  });

  const cache = new Map<string, Float32Array>();
  return {
    model: MODEL_LABEL,
    async embed(texts, kind) {
      // e5 models expect these prefixes for asymmetric retrieval.
      const prefixed = texts.map((text) => `${kind === "query" ? "query" : "passage"}: ${text}`);
      const missing = [...new Set(prefixed.filter((text) => !cache.has(text)))];
      for (let start = 0; start < missing.length; start += BATCH) {
        const batch = missing.slice(start, start + BATCH);
        const output = await withTimeout(extractor(batch, { pooling: "mean", normalize: true }), BATCH_TIMEOUT_MS);
        const [rows, size] = output.dims as [number, number];
        const data = output.data as Float32Array;
        for (let row = 0; row < rows; row += 1) cache.set(batch[row]!, data.slice(row * size, (row + 1) * size));
      }
      return prefixed.map((text) => cache.get(text)!);
    },
  };
}
