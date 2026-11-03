// The sentence-embedding model used by the optional semantic mode.
// intfloat/multilingual-e5-small (MIT), ONNX export by Xenova, 8-bit quantized.
export const MODEL_ID = "Xenova/multilingual-e5-small";
export const MODEL_LABEL = "multilingual-e5-small";
/** One-time download: model_quantized.onnx (118.3 MB) + tokenizer.json (17.1 MB) + configs. */
export const MODEL_DOWNLOAD_MB = 135;
export const MODEL_FILE_URL = `https://huggingface.co/${MODEL_ID}/resolve/main/onnx/model_quantized.onnx`;
/** Transformers.js keeps downloaded files in this Cache Storage bucket. */
export const MODEL_CACHE_NAME = "transformers-cache";
