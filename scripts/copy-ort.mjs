// Copies the ONNX Runtime Web files the semantic mode needs into public/ort/, so the site serves
// them itself instead of loading them from a third-party CDN. Runs before dev and build.
import { copyFile, mkdir } from "node:fs/promises";

const FILES = [
  "ort-wasm-simd-threaded.asyncify.mjs",
  "ort-wasm-simd-threaded.asyncify.wasm",
  "ort-wasm-simd-threaded.mjs",
  "ort-wasm-simd-threaded.wasm",
];
const from = new URL("../node_modules/onnxruntime-web/dist/", import.meta.url);
const to = new URL("../public/ort/", import.meta.url);
await mkdir(to, { recursive: true });
await Promise.all(FILES.map((file) => copyFile(new URL(file, from), new URL(file, to))));
console.log(`Copied ${FILES.length} ONNX Runtime files to public/ort/`);
